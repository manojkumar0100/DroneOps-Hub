const mongoose = require("mongoose");

const MissionSchema = new mongoose.Schema(
  {
    orgId: { type: String, default: "", index: true },
    siteId: { type: String, default: "site_default", index: true },

    name: { type: String, required: true, trim: true, index: true },

    // GeoJSON Polygon
    area: {
      type: { type: String, enum: ["Polygon"], default: "Polygon" },
      coordinates: {
        type: [[[Number]]], // [[[lng,lat],...]]
        required: true,
      },
    },

    pattern: {
      type: String,
      enum: ["PERIMETER", "CROSSHATCH"],
      required: true,
    },

    params: {
      altitudeM: { type: Number, min: 1, max: 500, default: 60 },
      overlapPct: { type: Number, min: 0, max: 95, default: 70 },
      speedMps: { type: Number, min: 0.5, max: 25, default: 5 },
      capture: {
        frequencySec: { type: Number, min: 1, max: 60, default: 2 },
        sensors: { type: [String], default: ["RGB"] },
      },
    },

    assignedDroneId: { type: mongoose.Schema.Types.ObjectId, default: null },

    status: {
      type: String,
      enum: ["DRAFT", "READY", "IN_PROGRESS", "PAUSED", "COMPLETED", "ABORTED"],
      default: "DRAFT",
      index: true,
    },

    totalWaypoints: { type: Number, default: 0 },
    completedWaypoints: { type: Number, default: 0 },
    report: {
      startBatteryPct: { type: Number, default: null },
      endBatteryPct: { type: Number, default: null },
      distanceM: { type: Number, default: 0 },
    },
    startedAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

MissionSchema.index({ area: "2dsphere" });

module.exports = mongoose.model("Mission", MissionSchema);
