const Mission = require("../models/Mission");
const Waypoint = require("../models/Waypoint");
const Drone = require("../models/Drone");
const MissionEvent = require("../models/MissionEvent");

const DEFAULT_STEP_MS = 12000; // 12 seconds per waypoint (MVP)

// In-memory runners (OK for MVP). Later: Redis/queue for scaling.
const runners = new Map(); // missionId -> { timer, isPaused, stepMs }

// ---------------- Helpers ----------------
function calcProgress(completed, total) {
  if (!total || total <= 0) return 0;
  return Math.min(100, Math.max(0, (completed / total) * 100));
}

function calcEtaSec(remainingWaypoints, stepMs) {
  return Math.max(0, Math.round((remainingWaypoints * stepMs) / 1000));
}

function haversineM(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

async function logEvent(missionId, type, message = "") {
  try {
    await MissionEvent.create({ missionId, type, message, ts: new Date() });
  } catch (e) {
    console.error("MissionEvent log failed:", e.message);
  }
}

async function emitTelemetry(io, mission, drone, stepMs) {
  const total = mission.totalWaypoints || 0;
  const completed = mission.completedWaypoints || 0;
  const remaining = Math.max(0, total - completed);

  const coords = drone?.lastLocation?.coordinates || [];
  const lng = coords[0];
  const lat = coords[1];

  io.to(`mission:${String(mission._id)}`).emit("mission:telemetry", {
    missionId: String(mission._id),
    droneId: drone ? String(drone._id) : null,
    status: mission.status,
    completedWaypoints: completed,
    totalWaypoints: total,
    progressPct: Number(calcProgress(completed, total).toFixed(2)),
    etaSec: calcEtaSec(remaining, stepMs),
    batteryPct: drone?.batteryPct ?? null,
    lat,
    lng,
    updatedAt: new Date().toISOString()
  });
}

function stopRunner(missionId) {
  const r = runners.get(String(missionId));
  if (!r) return;
  clearInterval(r.timer);
  runners.delete(String(missionId));
}

// Ensure mission + drone get cleaned up, report endBattery written, telemetry emitted.
async function finalizeMission(io, mission, drone, { status, eventType, eventMsg, stepMs }) {
  try {
    await logEvent(String(mission._id), eventType, eventMsg);

    mission.status = status;
    mission.endedAt = new Date();

    // Step 4: write end battery (if drone exists)
    mission.report = mission.report || {};
    mission.report.endBatteryPct = drone?.batteryPct ?? mission.report.endBatteryPct ?? null;

    await mission.save();

    if (drone) {
      drone.status = "AVAILABLE";
      drone.currentMissionId = null;
      await drone.save();

      await emitTelemetry(io, mission, drone, stepMs);
    }
  } finally {
    stopRunner(String(mission._id));
  }
}

// ---------------- Core Tick ----------------
async function tick(io, missionId) {
  const mid = String(missionId);
  const runner = runners.get(mid);
  if (!runner || runner.isPaused) return;

  // Always reload mission for correctness
  const mission = await Mission.findById(mid);
  if (!mission) return stopRunner(mid);

  if (mission.status !== "IN_PROGRESS") {
    // mission paused/aborted/completed elsewhere
    return stopRunner(mid);
  }

  const droneId = mission.assignedDroneId;
  if (!droneId) {
    await logEvent(mid, "ERROR", "No assigned drone found");
    mission.status = "ABORTED";
    mission.endedAt = new Date();
    await mission.save();
    return stopRunner(mid);
  }

  const drone = await Drone.findById(droneId);
  if (!drone) {
    await logEvent(mid, "ERROR", "Assigned drone missing");
    mission.status = "ABORTED";
    mission.endedAt = new Date();
    await mission.save();
    return stopRunner(mid);
  }

  // Battery safety
  if ((drone.batteryPct ?? 0) <= 10) {
    await finalizeMission(io, mission, drone, {
      status: "ABORTED",
      eventType: "AUTO_ABORT",
      eventMsg: "Battery too low, mission aborted",
      stepMs: runner.stepMs
    });
    return;
  }

  const nextSeq = (mission.completedWaypoints || 0) + 1;

  // Done
  if (nextSeq > (mission.totalWaypoints || 0)) {
    await finalizeMission(io, mission, drone, {
      status: "COMPLETED",
      eventType: "COMPLETED",
      eventMsg: "Mission completed successfully",
      stepMs: runner.stepMs
    });
    return;
  }

  // Get next waypoint
  const wp = await Waypoint.findOne({ missionId: mid, seq: nextSeq }).lean();
  if (!wp) {
    await finalizeMission(io, mission, drone, {
      status: "ABORTED",
      eventType: "ERROR",
      eventMsg: `Waypoint seq ${nextSeq} not found`,
      stepMs: runner.stepMs
    });
    return;
  }

  // ---- Step 4 distance tracking: capture previous coords BEFORE moving ----
  const prev = drone.lastLocation?.coordinates;
  const prevLng = prev?.[0];
  const prevLat = prev?.[1];

  // Update drone location + heartbeat + battery drain
  const drain = 0.6; // MVP drain per tick
  drone.lastLocation = { type: "Point", coordinates: [wp.lng, wp.lat] };
  drone.lastSeenAt = new Date();
  drone.batteryPct = Math.max(0, (drone.batteryPct ?? 100) - drain);
  await drone.save();

  // Update mission progress
  mission.completedWaypoints = nextSeq;

  // ---- Step 4: accumulate distance (only if we had a previous point) ----
  mission.report = mission.report || {};
  if (prevLat != null && prevLng != null) {
    mission.report.distanceM =
      (mission.report.distanceM || 0) + haversineM(prevLat, prevLng, wp.lat, wp.lng);
  }

  await mission.save();

  await emitTelemetry(io, mission, drone, runner.stepMs);
}

// ---------------- Public Controls ----------------
async function startMission(io, missionId, { stepMs = DEFAULT_STEP_MS } = {}) {
  const mid = String(missionId);

  if (runners.has(mid)) {
    return { ok: true, alreadyRunning: true };
  }

  const mission = await Mission.findById(mid);
  if (!mission) return { ok: false, error: "Mission not found" };

  if (mission.status !== "READY") {
    return { ok: false, error: `Mission must be READY to start. Current: ${mission.status}` };
  }

  if (!mission.totalWaypoints || mission.totalWaypoints <= 0) {
    return { ok: false, error: "Mission has no waypoints. Generate path first." };
  }

  // Pick an AVAILABLE drone
  const drone = await Drone.findOne({
    orgId: mission.orgId,
    siteId: mission.siteId,
    status: "AVAILABLE",
    batteryPct: { $gt: 20 }
  }).sort({ updatedAt: -1 });

  if (!drone) return { ok: false, error: "No AVAILABLE drone with battery > 20%" };

  // Assign & start
  mission.assignedDroneId = drone._id;
  mission.status = "IN_PROGRESS";
  mission.startedAt = new Date();
  mission.endedAt = null;
  mission.completedWaypoints = 0;

  // ---- Step 4: initialize reporting fields ----
  mission.report = mission.report || {};
  mission.report.startBatteryPct = drone.batteryPct ?? null;
  mission.report.endBatteryPct = null;
  mission.report.distanceM = 0;

  await mission.save();

  drone.status = "IN_MISSION";
  drone.currentMissionId = mission._id;
  await drone.save();

  await logEvent(mid, "STARTED", `Mission started with drone ${drone.name}`);

  const timer = setInterval(() => tick(io, mid).catch(console.error), stepMs);
  runners.set(mid, { timer, isPaused: false, stepMs });

  await emitTelemetry(io, mission, drone, stepMs);

  return { ok: true, missionId: mid, droneId: String(drone._id), stepMs };
}

async function pauseMission(io, missionId) {
  const mid = String(missionId);

  const mission = await Mission.findById(mid);
  if (!mission) return { ok: false, error: "Mission not found" };
  if (mission.status !== "IN_PROGRESS") return { ok: false, error: `Cannot pause in ${mission.status}` };

  const runner = runners.get(mid);
  if (runner) runner.isPaused = true;

  mission.status = "PAUSED";
  await mission.save();

  await logEvent(mid, "PAUSED", "Mission paused");

  const drone = mission.assignedDroneId ? await Drone.findById(mission.assignedDroneId) : null;
  if (runner) await emitTelemetry(io, mission, drone, runner.stepMs);

  return { ok: true };
}

async function resumeMission(io, missionId) {
  const mid = String(missionId);

  const mission = await Mission.findById(mid);
  if (!mission) return { ok: false, error: "Mission not found" };
  if (mission.status !== "PAUSED") return { ok: false, error: `Cannot resume in ${mission.status}` };

  const runner = runners.get(mid);
  if (!runner) return { ok: false, error: "Runner not found (server restarted). Start again not supported in MVP." };

  runner.isPaused = false;

  mission.status = "IN_PROGRESS";
  await mission.save();

  await logEvent(mid, "RESUMED", "Mission resumed");

  const drone = mission.assignedDroneId ? await Drone.findById(mission.assignedDroneId) : null;
  await emitTelemetry(io, mission, drone, runner.stepMs);

  return { ok: true };
}

async function abortMission(io, missionId, reason = "Aborted by operator") {
  const mid = String(missionId);

  const mission = await Mission.findById(mid);
  if (!mission) return { ok: false, error: "Mission not found" };

  if (!["IN_PROGRESS", "PAUSED", "READY"].includes(mission.status)) {
    return { ok: false, error: `Cannot abort in ${mission.status}` };
  }

  const runner = runners.get(mid);
  const stepMs = runner?.stepMs ?? DEFAULT_STEP_MS;

  // If mission was READY and not started yet: no drone assigned.
  let drone = null;
  if (mission.assignedDroneId) {
    drone = await Drone.findById(mission.assignedDroneId);
  }

  // Mark status, set end battery if possible, release drone, emit telemetry
  mission.status = "ABORTED";
  mission.endedAt = new Date();

  mission.report = mission.report || {};
  mission.report.endBatteryPct = drone?.batteryPct ?? mission.report.endBatteryPct ?? null;

  await mission.save();
  await logEvent(mid, "ABORTED", reason);

  if (drone) {
    drone.status = "AVAILABLE";
    drone.currentMissionId = null;
    await drone.save();
    await emitTelemetry(io, mission, drone, stepMs);
  }

  stopRunner(mid);
  return { ok: true };
}

module.exports = {
  startMission,
  pauseMission,
  resumeMission,
  abortMission
};
