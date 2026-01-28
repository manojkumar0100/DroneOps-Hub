const router = require("express").Router();
const ctrl = require("../controllers/mission.controller");

/**
 * @openapi
 * components:
 *   schemas:
 *     Mission:
 *       type: object
 *       properties:
 *         _id: { type: string }
 *         name: { type: string }
 *         pattern: { type: string, enum: [PERIMETER, CROSSHATCH] }
 *         status: { type: string, enum: [DRAFT, READY, IN_PROGRESS, PAUSED, COMPLETED, ABORTED] }
 *         totalWaypoints: { type: number }
 *         completedWaypoints: { type: number }
 *         params:
 *           type: object
 *           properties:
 *             altitudeM: { type: number }
 *             overlapPct: { type: number }
 *             speedMps: { type: number }
 *             capture:
 *               type: object
 *               properties:
 *                 frequencySec: { type: number }
 *                 sensors:
 *                   type: array
 *                   items: { type: string }
 */

/**
 * @openapi
 * /api/missions:
 *   post:
 *     summary: Create mission (DRAFT)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, area, pattern]
 *             properties:
 *               name: { type: string, example: "Perimeter Scan - Block A" }
 *               orgId: { type: string, example: "" }
 *               siteId: { type: string, example: "site_default" }
 *               pattern: { type: string, enum: [PERIMETER, CROSSHATCH] }
 *               area:
 *                 type: object
 *                 properties:
 *                   coordinates:
 *                     type: array
 *                     example: [[[77.59,12.97],[77.60,12.97],[77.60,12.98],[77.59,12.98],[77.59,12.97]]]
 *               params:
 *                 type: object
 *                 properties:
 *                   altitudeM: { type: number, example: 60 }
 *                   overlapPct: { type: number, example: 70 }
 *                   speedMps: { type: number, example: 5 }
 *                   capture:
 *                     type: object
 *                     properties:
 *                       frequencySec: { type: number, example: 2 }
 *                       sensors:
 *                         type: array
 *                         items: { type: string }
 *                         example: ["RGB"]
 *     responses:
 *       201:
 *         description: Created mission
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Mission'
 */
router.post("/", ctrl.createMission);

/**
 * @openapi
 * /api/missions:
 *   get:
 *     summary: List missions
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string }
 *       - in: query
 *         name: q
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, example: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, example: 20 }
 *     responses:
 *       200:
 *         description: Mission list
 */
router.get("/", ctrl.listMissions);

/**
 * @openapi
 * /api/missions/{id}:
 *   get:
 *     summary: Get mission details
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Mission details
 *       404:
 *         description: Not found
 */
router.get("/:id", ctrl.getMission);

/**
 * @openapi
 * /api/missions/{id}/generate-path:
 *   post:
 *     summary: Generate waypoints for mission (PERIMETER/CROSSHATCH)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Path generated
 *       400:
 *         description: Invalid status
 *       404:
 *         description: Not found
 */
router.post("/:id/generate-path", ctrl.generatePath);

module.exports = router;
