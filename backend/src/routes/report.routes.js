const router = require("express").Router();
const ctrl = require("../controllers/report.controller");

/**
 * @openapi
 * /api/reports/summary:
 *   get:
 *     summary: Org-wide survey summary (missions count, distance, duration)
 *     parameters:
 *       - in: query
 *         name: orgId
 *         schema: { type: string, example:  }
 *       - in: query
 *         name: siteId
 *         schema: { type: string, example: site_default }
 *       - in: query
 *         name: from
 *         schema: { type: string, example: 2026-01-01T00:00:00.000Z }
 *       - in: query
 *         name: to
 *         schema: { type: string, example: 2026-02-01T00:00:00.000Z }
 *     responses:
 *       200:
 *         description: Summary report
 */
router.get("/summary", ctrl.orgSummary);

/**
 * @openapi
 * /api/reports/missions/{id}:
 *   get:
 *     summary: Mission report (duration, distance, battery, timeline)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Mission report
 *       404:
 *         description: Not found
 */
router.get("/missions/:id", ctrl.missionReport);

module.exports = router;
