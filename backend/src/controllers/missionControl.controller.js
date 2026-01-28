const Mission = require("../models/Mission");
const { startMission, pauseMission, resumeMission, abortMission } = require("../services/missionRunner");

exports.start = async (req, res) => {
  const { id } = req.params;
  const { stepMs } = req.body || {}; // optional: customize tick interval
  const io = req.app.get("io");

  const result = await startMission(io, id, { stepMs: stepMs ? Number(stepMs) : undefined });
  if (!result.ok) return res.status(400).json(result);
  return res.json(result);
};

exports.pause = async (req, res) => {
  const { id } = req.params;
  const io = req.app.get("io");
  const result = await pauseMission(io, id);
  if (!result.ok) return res.status(400).json(result);
  return res.json(result);
};

exports.resume = async (req, res) => {
  const { id } = req.params;
  const io = req.app.get("io");
  const result = await resumeMission(io, id);
  if (!result.ok) return res.status(400).json(result);
  return res.json(result);
};

exports.abort = async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body || {};
  const io = req.app.get("io");
  const result = await abortMission(io, id, reason || "Aborted by operator");
  if (!result.ok) return res.status(400).json(result);
  return res.json(result);
};

// optional: quick mission status fetch for monitor
exports.status = async (req, res) => {
  const { id } = req.params;
  const mission = await Mission.findById(id).lean();
  if (!mission) return res.status(404).json({ ok: false, error: "Mission not found" });
  res.json({ ok: true, mission });
};
