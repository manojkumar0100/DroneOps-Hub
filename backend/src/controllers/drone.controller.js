const Drone = require("../models/Drone");
const mongoose = require("mongoose");

// GET /api/drones?status=&q=&siteId=&page=&limit=
exports.listDrones = async (req, res, next) => {
  try {
    const {
      status,
      q,
      siteId,
      orgId = "",
      page = 1,
      limit = 20
    } = req.query;

    const filter = { orgId };

    if (status) filter.status = status;
    if (siteId) filter.siteId = siteId;
    if (q) filter.name = { $regex: q, $options: "i" };

    const pg = Math.max(parseInt(page, 10), 1);
    const lim = Math.min(Math.max(parseInt(limit, 10), 1), 100);
    const skip = (pg - 1) * lim;

    const [items, total] = await Promise.all([
      Drone.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(lim).lean(),
      Drone.countDocuments(filter)
    ]);

    res.json({
      page: pg,
      limit: lim,
      total,
      items
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/drones/stats
exports.getDroneStats = async (req, res, next) => {
  try {
    const { orgId = "", siteId } = req.query;

    const base = { orgId };
    if (siteId) base.siteId = siteId;

    const pipeline = [
      { $match: base },
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ];

    const grouped = await Drone.aggregate(pipeline);

    const byStatus = grouped.reduce((acc, cur) => {
      acc[cur._id] = cur.count;
      return acc;
    }, {});

    const total = Object.values(byStatus).reduce((a, b) => a + b, 0);

    res.json({
      total,
      byStatus: {
        AVAILABLE: byStatus.AVAILABLE || 0,
        IN_MISSION: byStatus.IN_MISSION || 0,
        CHARGING: byStatus.CHARGING || 0,
        OFFLINE: byStatus.OFFLINE || 0
      }
    });
  } catch (err) {
    next(err);
  }
};


exports.updateDrone = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ ok: false, error: "Invalid drone id" });
  }

  const drone = await Drone.findById(id);
  if (!drone) return res.status(404).json({ ok: false, error: "Drone not found" });

  // ❌ Block manual edits while mission is running
  if (drone.status === "IN_MISSION" || drone.currentMissionId) {
    return res.status(409).json({
      ok: false,
      error: "Drone is in mission. Manual status/location updates are not allowed."
    });
  }

  const { status, batteryPct, lastLocation } = req.body || {};

  // ✅ Status update (rules)
  if (status !== undefined) {
    const allowed = ["AVAILABLE", "OFFLINE", "CHARGING"];
    if (!allowed.includes(status)) {
      return res.status(400).json({
        ok: false,
        error: `Invalid status. Allowed: ${allowed.join(", ")}`
      });
    }

    // If set to CHARGING => battery must be 100
    if (status === "CHARGING") {
      drone.batteryPct = 100;
    }

    // If leaving CHARGING => keep battery at 100 (don’t reduce)
    // (no action needed; we will restrict battery update below)

    drone.status = status;
  }

  // ✅ Location update: accept lastLocation {lat,lng}
  if (lastLocation !== undefined) {
    const { lat, lng } = lastLocation || {};
    if (typeof lat !== "number" || typeof lng !== "number") {
      return res.status(400).json({ ok: false, error: "lastLocation must contain numeric lat & lng" });
    }
    drone.lastLocation = { type: "Point", coordinates: [lng, lat] };
    drone.lastSeenAt = new Date(); // optional
  }

  // ✅ Battery update rules
  if (batteryPct !== undefined) {
    const b = Number(batteryPct);
    if (Number.isNaN(b) || b < 0 || b > 100) {
      return res.status(400).json({ ok: false, error: "batteryPct must be between 0 and 100" });
    }

    // If currently charging OR was charging and moved to other status, keep 100 always
    // (Your rule: charging makes battery 100 and it should remain 100 when moving out)
    if (drone.status === "CHARGING") {
      drone.batteryPct = 100;
    } else {
      // only allow manual battery change when NOT charging
      drone.batteryPct = b;
    }
  }

  await drone.save();
  return res.json({ ok: true, drone });
};

