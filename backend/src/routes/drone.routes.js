const router = require("express").Router();
const ctrl = require("../controllers/drone.controller");

/**
 * @openapi
 * components:
 *   schemas:
 *     Drone:
 *       type: object
 *       properties:
 *         _id: { type: string, example: "65f0c2b9c2b1a1d1a1111111" }
 *         name: { type: string, example: "DR-001" }
 *         status: { type: string, example: "AVAILABLE" }
 *         batteryPct: { type: number, example: 87 }
 *         lastSeenAt: { type: string, example: "2026-01-27T18:30:00.000Z" }
 *         lastLocation:
 *           type: object
 *           properties:
 *             type: { type: string, example: "Point" }
 *             coordinates:
 *               type: array
 *               items: { type: number }
 *               example: [77.5946, 12.9716]
 */

/**
 * @openapi
 * /api/drones:
 *   get:
 *     summary: List drones
 *     description: Returns paginated drones with optional filters.
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [AVAILABLE, IN_MISSION, CHARGING, OFFLINE] }
 *       - in: query
 *         name: q
 *         schema: { type: string }
 *         description: Search by drone name
 *       - in: query
 *         name: siteId
 *         schema: { type: string }
 *       - in: query
 *         name: orgId
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, example: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, example: 20 }
 *     responses:
 *       200:
 *         description: Drone list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 page: { type: integer }
 *                 limit: { type: integer }
 *                 total: { type: integer }
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Drone'
 */
router.get("/", ctrl.listDrones);

/**
 * @openapi
 * /api/drones/stats:
 *   get:
 *     summary: Drone counts for dashboard cards
 *     parameters:
 *       - in: query
 *         name: orgId
 *         schema: { type: string }
 *       - in: query
 *         name: siteId
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Counts by status
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 total: { type: integer, example: 10 }
 *                 byStatus:
 *                   type: object
 *                   properties:
 *                     AVAILABLE: { type: integer, example: 5 }
 *                     IN_MISSION: { type: integer, example: 2 }
 *                     CHARGING: { type: integer, example: 1 }
 *                     OFFLINE: { type: integer, example: 2 }
 */
router.get("/stats", ctrl.getDroneStats);

/**
 * @openapi
 * /api/drones/{id}:
 *   patch:
 *     summary: Update drone status/battery/location
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status: { type: string, enum: [AVAILABLE, IN_MISSION, CHARGING, OFFLINE] }
 *               batteryPct: { type: number, example: 65 }
 *               lastLocation:
 *                 type: object
 *                 properties:
 *                   lng: { type: number, example: 77.5946 }
 *                   lat: { type: number, example: 12.9716 }
 *     responses:
 *       200:
 *         description: Updated drone
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Drone'
 *       404:
 *         description: Not found
 */
router.patch("/:id", ctrl.updateDrone);

module.exports = router;
