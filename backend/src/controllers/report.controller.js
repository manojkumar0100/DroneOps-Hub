const Mission = require("../models/Mission");
const Waypoint = require("../models/Waypoint");
const MissionEvent = require("../models/MissionEvent");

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

function durationSec(startedAt, endedAt) {
  if (!startedAt) return 0;
  const end = endedAt ? new Date(endedAt) : new Date();
  return Math.max(0, Math.round((end - new Date(startedAt)) / 1000));
}

async function computeDistanceFromWaypoints(missionId, completedWaypoints, totalWaypoints) {
  const upto = Math.max(0, Math.min(completedWaypoints || 0, totalWaypoints || completedWaypoints || 0));
  if (upto < 2) return 0;

  const points = await Waypoint.find({ missionId, seq: { $lte: upto } })
    .sort({ seq: 1 })
    .select({ lat: 1, lng: 1, seq: 1, _id: 0 })
    .lean();

  let dist = 0;
  for (let i = 1; i < points.length; i++) {
    dist += haversineM(points[i - 1].lat, points[i - 1].lng, points[i].lat, points[i].lng);
  }
  return dist;
}

// GET /api/reports/summary
exports.orgSummary = async (req, res, next) => {
  try {
    const {
      orgId = "",
      siteId,
      from,
      to
    } = req.query;

    const filter = { orgId };
    if (siteId) filter.siteId = siteId;

    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to) filter.createdAt.$lte = new Date(to);
    }

    const missions = await Mission.find(filter).select({
      status: 1,
      startedAt: 1,
      endedAt: 1,
      report: 1
    }).lean();

    const byStatus = missions.reduce((acc, m) => {
      acc[m.status] = (acc[m.status] || 0) + 1;
      return acc;
    }, {});

    const total = missions.length;
    const completed = byStatus.COMPLETED || 0;
    const aborted = byStatus.ABORTED || 0;

    let totalDurationSec = 0;
    let totalDistanceM = 0;

    for (const m of missions) {
      totalDurationSec += durationSec(m.startedAt, m.endedAt);
      totalDistanceM += (m.report?.distanceM || 0);
    }

    res.json({
      orgId,
      siteId: siteId || null,
      totalMissions: total,
      byStatus,
      completedMissions: completed,
      abortedMissions: aborted,
      completionRatePct: total ? Number(((completed / total) * 100).toFixed(2)) : 0,
      totalDurationSec,
      totalDistanceM,
      totalDistanceKm: Number((totalDistanceM / 1000).toFixed(3))
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/reports/missions/:id
exports.missionReport = async (req, res, next) => {
  try {
    const { id } = req.params;

    const mission = await Mission.findById(id).lean();
    if (!mission) return res.status(404).json({ error: "Mission not found" });

    const events = await MissionEvent.find({ missionId: id })
      .sort({ ts: 1 })
      .select({ type: 1, message: 1, ts: 1, _id: 0 })
      .lean();

    const durSec = durationSec(mission.startedAt, mission.endedAt);

    // Use cached distance if available, else compute from waypoints
    let distM = mission.report?.distanceM || 0;
    if (!distM) {
      distM = await computeDistanceFromWaypoints(
        id,
        mission.completedWaypoints,
        mission.totalWaypoints
      );
    }

    const startB = mission.report?.startBatteryPct ?? null;
    const endB = mission.report?.endBatteryPct ?? null;

    res.json({
      missionId: id,
      name: mission.name,
      status: mission.status,
      pattern: mission.pattern,
      startedAt: mission.startedAt,
      endedAt: mission.endedAt,
      durationSec: durSec,
      totalWaypoints: mission.totalWaypoints || 0,
      completedWaypoints: mission.completedWaypoints || 0,
      progressPct: mission.totalWaypoints
        ? Number(((mission.completedWaypoints / mission.totalWaypoints) * 100).toFixed(2))
        : 0,
      distanceM: Number(distM.toFixed(2)),
      distanceKm: Number((distM / 1000).toFixed(3)),
      battery: {
        startPct: startB,
        endPct: endB,
        usedPct: (startB != null && endB != null) ? Number((startB - endB).toFixed(2)) : null
      },
      params: mission.params || {},
      timeline: events
    });
  } catch (err) {
    next(err);
  }
};
