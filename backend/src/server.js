require("dotenv").config();
const mongoose = require("mongoose");
const http = require("http");
const { Server } = require("socket.io");

const app = require("./app");
const { seedDronesIfEmpty } = require("./utils/seedDrones");

const PORT = process.env.PORT || 8080;

async function start() {
  try {
    mongoose.set("strictQuery", true);
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ MongoDB connected");

    await seedDronesIfEmpty();

    const server = http.createServer(app);

    const io = new Server(server, {
      cors: {
        origin: process.env.CORS_ORIGIN || "*",
        methods: ["GET", "POST", "PATCH"]
      }
    });

    // Make io available in controllers
    app.set("io", io);

    io.on("connection", (socket) => {
      // client joins room for a mission: mission:<id>
      socket.on("mission:join", ({ missionId }) => {
        if (missionId) socket.join(`mission:${String(missionId)}`);
      });

      socket.on("mission:leave", ({ missionId }) => {
        if (missionId) socket.leave(`mission:${String(missionId)}`);
      });
    });

    server.listen(PORT, () => {
    });
  } catch (err) {
    console.error("❌ Failed to start server:", err);
    process.exit(1);
  }
}

start();
