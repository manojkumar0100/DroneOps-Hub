const mongoose = require("mongoose");

const MissionEventSchema = new mongoose.Schema(
  {
    missionId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    type: { type: String, required: true }, // CREATED, PATH_GENERATED, etc.
    message: { type: String, default: "" },
    ts: { type: Date, default: Date.now, index: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model("MissionEvent", MissionEventSchema);
