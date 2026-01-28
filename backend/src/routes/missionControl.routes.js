const router = require("express").Router();
const ctrl = require("../controllers/missionControl.controller");

/**
 * @openapi
 * /api/missions/{id}/start:
 *   post:
 *     summary: Start mission (assigns an AVAILABLE drone and begins simulation)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               stepMs:
 *                 type: number
 *                 example: 12000
 *                 description: Tick interval in milliseconds (optional)
 *     responses:
 *       200:
 *         description: Started
 */
router.post("/:id/start", ctrl.start);

/**
 * @openapi
 * /api/missions/{id}/pause:
 *   post:
 *     summary: Pause mission
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Paused
 */
router.post("/:id/pause", ctrl.pause);

/**
 * @openapi
 * /api/missions/{id}/resume:
 *   post:
 *     summary: Resume mission
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Resumed
 */
router.post("/:id/resume", ctrl.resume);

/**
 * @openapi
 * /api/missions/{id}/abort:
 *   post:
 *     summary: Abort mission
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason:
 *                 type: string
 *                 example: Operator aborted due to weather
 *     responses:
 *       200:
 *         description: Aborted
 */
router.post("/:id/abort", ctrl.abort);

// optional
router.get("/:id/status", ctrl.status);

module.exports = router;
