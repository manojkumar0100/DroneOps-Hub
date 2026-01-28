const Mission = require("../models/Mission");
const Waypoint = require("../models/Waypoint");
const MissionEvent = require("../models/MissionEvent");

// ---------- helpers ----------
function bboxFromPolygon(coords) {
  // coords: [[[lng,lat],...]]
  const ring = coords?.[0] || [];
  let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity;
  for (const [lng, lat] of ring) {
    minLng = Math.min(minLng, lng);
    minLat = Math.min(minLat, lat);
    maxLng = Math.max(maxLng, lng);
    maxLat = Math.max(maxLat, lat);
  }
  return { minLng, minLat, maxLng, maxLat };
}

function lerp(a, b, t) { return a + (b - a) * t; }

// Very simple “perimeter”: use polygon ring points as waypoints (clean + valid MVP)
function generatePerimeterWaypoints(areaCoords, altitudeM) {
  const ring = areaCoords?.[0] || [];
  // Ensure closed ring: if last != first, add first at end
  const closed = ring.length > 0 &&
    (ring[0][0] !== ring[ring.length - 1][0] || ring[0][1] !== ring[ring.length - 1][1])
    ? [...ring, ring[0]]
    : ring;

  return closed.map(([lng, lat], idx) => ({
    seq: idx + 1,
    lng,
    lat,
    altitudeM
  }));
}

// Simple crosshatch: zig-zag lines inside bounding box (fast MVP).
// Note: not doing polygon clipping (we’ll mention as trade-off in write-up).
function generateCrosshatchWaypoints(areaCoords, altitudeM, overlapPct) {
  const { minLng, minLat, maxLng, maxLat } = bboxFromPolygon(areaCoords);

  // Step size based on overlap: higher overlap => smaller spacing.
  // This is a simplified heuristic (good enough for MVP).
  const lngSpan = maxLng - minLng;
  const latSpan = maxLat - minLat;

  const lines = 10; // fixed lines for MVP; scalable later
  const stepLat = latSpan / Math.max(lines, 1);

  const pointsPerLine = 12; // fixed sampling
  const waypoints = [];
  let seq = 1;

  for (let i = 0; i <= lines; i++) {
    const lat = minLat + i * stepLat;

    const forward = i % 2 === 0;
    for (let j = 0; j <= pointsPerLine; j++) {
      const t = j / pointsPerLine;
      const lng = forward ? lerp(minLng, maxLng, t) : lerp(maxLng, minLng, t);
      waypoints.push({ seq: seq++, lng, lat, altitudeM });
    }
  }

  // Optional: add second pass perpendicular for “crosshatch”
  // quick version: vertical lines
  const cols = 6;
  const stepLng = lngSpan / Math.max(cols, 1);
  for (let c = 0; c <= cols; c++) {
    const lng = minLng + c * stepLng;
    const forward = c % 2 === 0;
    for (let j = 0; j <= pointsPerLine; j++) {
      const t = j / pointsPerLine;
      const lat = forward ? lerp(minLat, maxLat, t) : lerp(maxLat, minLat, t);
      waypoints.push({ seq: seq++, lng, lat, altitudeM });
    }
  }

  return waypoints;
}

// ---------- APIs ----------

// POST /api/missions
exports.createMission = async (req, res, next) => {
  try {
    const {
      name,
      orgId = "",
      siteId = "site_default",
      area,
      pattern,
      params
    } = req.body;

    if (!name || !area?.coordinates || !pattern) {
      return res.status(400).json({ error: "name, area.coordinates, pattern are required" });
    }

    const mission = await Mission.create({
      name,
      orgId,
      siteId,
      area: { type: "Polygon", coordinates: area.coordinates },
      pattern,
      params: {
        altitudeM: params?.altitudeM ?? 60,
        overlapPct: params?.overlapPct ?? 70,
        speedMps: params?.speedMps ?? 5,
        capture: {
          frequencySec: params?.capture?.frequencySec ?? 2,
          sensors: params?.capture?.sensors ?? ["RGB"]
        }
      },
      status: "DRAFT"
    });

    await MissionEvent.create({
      missionId: mission._id,
      type: "CREATED",
      message: "Mission created"
    });

    res.status(201).json(mission);
  } catch (err) {
    next(err);
  }
};

// GET /api/missions?status=&q=&page=&limit=
exports.listMissions = async (req, res, next) => {
  try {
    const {
      orgId = "",
      siteId,
      status,
      q,
      page = 1,
      limit = 20
    } = req.query;

    const filter = { orgId };
    if (siteId) filter.siteId = siteId;
    if (status) filter.status = status;
    if (q) filter.name = { $regex: q, $options: "i" };

    const pg = Math.max(parseInt(page, 10), 1);
    const lim = Math.min(Math.max(parseInt(limit, 10), 1), 100);
    const skip = (pg - 1) * lim;

    const [items, total] = await Promise.all([
      Mission.find(filter)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(lim)
        .lean(),
      Mission.countDocuments(filter)
    ]);

    res.json({ page: pg, limit: lim, total, items });
  } catch (err) {
    next(err);
  }
};

// GET /api/missions/:id
exports.getMission = async (req, res, next) => {
  try {
    const { id } = req.params;

    const mission = await Mission.findById(id).lean();
    if (!mission) return res.status(404).json({ error: "Mission not found" });

    const [waypointsCount, recentEvents] = await Promise.all([
      Waypoint.countDocuments({ missionId: id }),
      MissionEvent.find({ missionId: id }).sort({ ts: -1 }).limit(20).lean()
    ]);

    res.json({ ...mission, waypointsCount, recentEvents });
  } catch (err) {
    next(err);
  }
};

// POST /api/missions/:id/generate-path
exports.generatePath = async (req, res, next) => {
  try {
    const { id } = req.params;

    const mission = await Mission.findById(id);
    if (!mission) return res.status(404).json({ error: "Mission not found" });

    if (!["DRAFT", "READY"].includes(mission.status)) {
      return res.status(400).json({ error: `Cannot generate path in status ${mission.status}` });
    }

    const altitudeM = mission.params?.altitudeM ?? 60;
    const overlapPct = mission.params?.overlapPct ?? 70;

    // Clear existing waypoints (idempotent)
    await Waypoint.deleteMany({ missionId: id });

    let wps = [];
    if (mission.pattern === "PERIMETER") {
      wps = generatePerimeterWaypoints(mission.area.coordinates, altitudeM);
    } else {
      wps = generateCrosshatchWaypoints(mission.area.coordinates, altitudeM, overlapPct);
    }

    // Bulk insert
    const docs = wps.map((w) => ({ missionId: mission._id, ...w }));
    if (docs.length) await Waypoint.insertMany(docs, { ordered: false });

    mission.totalWaypoints = docs.length;
    mission.completedWaypoints = 0;
    mission.status = "READY";
    await mission.save();

    await MissionEvent.create({
      missionId: mission._id,
      type: "PATH_GENERATED",
      message: `Generated ${docs.length} waypoints using ${mission.pattern}`
    });

    res.json({
      missionId: mission._id,
      status: mission.status,
      totalWaypoints: mission.totalWaypoints
    });
  } catch (err) {
    // in case duplicate seq errors happen due to race, return clean error
    next(err);
  }
};
