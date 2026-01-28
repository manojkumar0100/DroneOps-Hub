# 🚀 DroneOps Hub  
### Enterprise Drone Survey & Mission Management Platform

DroneOps Hub is a full-stack web platform designed to help organizations plan, manage, monitor, and analyze autonomous drone survey operations across multiple sites and locations.

It provides a centralized control system for mission planning, real-time fleet monitoring, intelligent flight path execution, and comprehensive survey reporting — enabling safer, faster, and more reliable drone-based inspections and mapping workflows.

---

## 🌐 Live Deployment

🔹 **Frontend (Vercel)**  
👉 https://drone-ops-hub.vercel.app/

🔹 **Backend API (Render)**  
👉 https://droneops-hub.onrender.com

🔹 **API Documentation (Swagger)**  
👉 https://droneops-hub.onrender.com/api-docs/

🔹 **Database (MongoDB Atlas)**  
Cloud-hosted, persistent production database

---

## 🎯 Problem Statement

Modern enterprises require scalable and reliable systems to manage large fleets of drones for:

- Facility inspections  
- Security patrols  
- Infrastructure monitoring  
- Site mapping  
- Survey automation  

Traditional systems lack centralized coordination, real-time monitoring, and operational analytics.

DroneOps Hub addresses this by building a robust mission management backbone — focusing on orchestration, monitoring, and reporting rather than raw sensor processing.

---

## 🌟 Key Features

### 🗺️ Mission Planning & Configuration
- Define survey areas using GeoJSON polygons
- Configure flight altitude, speed, overlap, and sensors
- Support for advanced patterns:
  - Perimeter Scan
  - Crosshatch Survey
- Automatic waypoint generation

### 🚁 Fleet Management Dashboard
- Organization-wide drone inventory
- Real-time status tracking:
  - Available
  - In Mission
  - Charging
  - Offline
- Battery monitoring
- Manual status & location updates (with safety rules)

### 📡 Real-time Mission Monitoring
- Live drone movement on interactive map (Leaflet)
- Real-time telemetry using Socket.IO
- Progress tracking (% complete, ETA)
- Battery drain simulation
- Mission timeline events

### 🎮 Mission Control
- Start / Pause / Resume / Abort missions
- Automatic drone assignment
- Safety checks (battery threshold, waypoint validation)
- State machine-based execution engine

### 📊 Survey Reports & Analytics
- Organization-wide mission summaries
- Completion rate analysis
- Distance and duration metrics
- Battery usage reports
- Per-mission detailed analytics
- Event timeline playback

### ⚡ Scalable Architecture
- REST + WebSocket hybrid communication
- Stateless API design
- Modular service layers
- Cloud-native deployment

---

## 🏗️ System Architecture

Frontend (React + Vite)
↓
REST API + WebSocket
↓
Backend (Node.js + Express + Socket.IO)
↓
MongoDB Atlas (Cloud Database)


### Architecture Highlights
- Real-time telemetry via Socket.IO
- Mission runner simulation engine
- Persistent state using MongoDB
- Event-driven monitoring
- Query-based analytics layer

---

## 📁 Project Structure

DroneOps-Hub/
│
├── frontend/ # React UI (Dashboards, Maps, Reports)
│
├── backend/ # Node.js API + Socket Server
│
└── README.md


---

## 🛠️ Tech Stack

### Frontend
- React.js (Vite)
- Tailwind CSS
- React Query
- React Router
- Leaflet / React-Leaflet
- Socket.IO Client

### Backend
- Node.js
- Express.js
- Socket.IO
- Mongoose
- Swagger (OpenAPI)

### Database
- MongoDB Atlas (Cloud Hosted)

### Deployment
- Frontend → Vercel
- Backend → Render
- Database → MongoDB Atlas

---

## 🔐 Safety & Reliability Design

- Mission state machine enforcement
- Battery threshold auto-abort
- Manual control restrictions during missions
- Atomic database updates
- Connection recovery for WebSockets
- Fail-safe drone release logic
- Input validation and schema enforcement

---


## ⚖️ Trade-offs & Design Decisions

### Simulation vs Real Hardware
- Implemented a deterministic simulator for mission execution
- Allows scalable testing without physical drones

### In-Memory Runners
- Used in-memory mission runners (Map-based)
- Simplifies MVP
- Can be replaced with Redis/Queue in production

### Stateless APIs
- Backend kept stateless where possible
- Enables horizontal scaling

### WebSockets vs Polling
- WebSockets chosen for telemetry
- Reduced latency and bandwidth

---

## 🚀 Deployment Setup

### Frontend (Vercel)
- Root: `/frontend`
- Build: `npm run build`
- Output: `dist`

### Backend (Render)
- Root: `/backend`
- Start: `npm start`
- Environment Variables:
  - `MONGODB_URI`
  - `CORS_ORIGIN`
  - `NODE_ENV=production`

### Database
- MongoDB Atlas with IP whitelist
- Read/write user configuration

---

## 🧪 Local Development

### Backend
cd backend
npm install
npm run dev

### Frontend
cd frontend
npm install
npm run dev

Set .env files for local development.

📈 Future Enhancements

Multi-tenant authentication (RBAC)
Mission scheduling
Predictive battery analytics
AI-powered path optimization
Offline-first drone sync
PDF/CSV report export
Kubernetes deployment
Redis-backed mission queue

📄 License
MIT License