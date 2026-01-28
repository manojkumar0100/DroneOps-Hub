const mongoose = require("mongoose");

const DroneSchema = new mongoose.Schema(
  {
    orgId: { type: String, default: "", index: true },
    siteId: { type: String, default: "site_default", index: true },

    name: { type: String, required: true, trim: true, index: true },

    status: {
      type: String,
      enum: ["AVAILABLE", "IN_MISSION", "CHARGING", "OFFLINE"],
      default: "AVAILABLE",
      index: true
    },

    batteryPct: { type: Number, min: 0, max: 100, default: 100, index: true },

    lastLocation: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: {
        type: [Number], // [lng, lat]
        default: [77.5946, 12.9716] // Bengaluru default
      }
    },

    lastSeenAt: { type: Date, default: Date.now, index: true },

    currentMissionId: { type: mongoose.Schema.Types.ObjectId, default: null }
  },
  { timestamps: true }
);

// Geo index for location queries later
DroneSchema.index({ lastLocation: "2dsphere" });

module.exports = mongoose.model("Drone", DroneSchema);
