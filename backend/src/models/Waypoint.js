const mongoose = require("mongoose");

const WaypointSchema = new mongoose.Schema(
  {
    missionId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    seq: { type: Number, required: true, index: true },

    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    altitudeM: { type: Number, required: true }
  },
  { timestamps: true }
);

// Ensure no duplicate seq per mission
WaypointSchema.index({ missionId: 1, seq: 1 }, { unique: true });

module.exports = mongoose.model("Waypoint", WaypointSchema);
