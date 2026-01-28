const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const { swaggerUi, swaggerSpec } = require("./config/swagger");
const droneRoutes = require("./routes/drone.routes");
const missionRoutes = require("./routes/mission.routes");
const missionControlRoutes = require("./routes/missionControl.routes");
const reportRoutes = require("./routes/report.routes");

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || "*" }));
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use("/api/drones", droneRoutes);
app.use("/api/missions", missionRoutes);
app.use("/api/missions", missionControlRoutes);   // Step 3 routes (start/pause/resume/abort)
app.use("/api/reports", reportRoutes);

// error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Internal Server Error" });
});

app.use((req, res) => {
  res.status(404).json({ error: "Not Found", path: req.originalUrl });
});

module.exports = app;
