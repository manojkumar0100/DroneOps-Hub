const Drone = require("../models/Drone");

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

exports.seedDronesIfEmpty = async () => {
  const count = await Drone.countDocuments({ orgId: "" });
  if (count > 0) return;

  const statuses = ["AVAILABLE", "IN_MISSION", "CHARGING", "OFFLINE"];
  const base = { lng: 77.5946, lat: 12.9716 }; // Bengaluru

  const drones = Array.from({ length: 10 }).map((_, i) => ({
    orgId: "",
    siteId: "site_default",
    name: `DR-${String(i + 1).padStart(3, "0")}`,
    status: pick(statuses),
    batteryPct: rand(15, 100),
    lastLocation: {
      type: "Point",
      coordinates: [
        base.lng + (Math.random() - 0.5) * 0.2,
        base.lat + (Math.random() - 0.5) * 0.2
      ]
    },
    lastSeenAt: new Date()
  }));

  await Drone.insertMany(drones);
  console.log("✅ Seeded drones:", drones.length);
};
