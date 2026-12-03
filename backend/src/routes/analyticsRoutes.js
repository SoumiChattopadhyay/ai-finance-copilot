
const express = require("express");
const router = express.Router();

const {
    getSummary,
    getCategoryBreakdown,
    getTrends,
    getIncomeExpense
} = require("../controllers/analyticsController");

const verifyToken = require("../middleware/authMiddleware");

// All analytics routes require authentication
router.use(verifyToken);

/**
 * @swagger
 * /api/analytics/summary:
 *   get:
 *     summary: Get financial summary
 *     tags: [Analytics]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Start date (YYYY-MM-DD)
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: End date (YYYY-MM-DD)
 *     responses:
 *       200:
 *         description: Financial summary fetched successfully
 *       400:
 *         description: Invalid date filters
 *       401:
 *         description: Unauthorized
 */
router.get("/summary", getSummary);

/**
 * @swagger
 * /api/analytics/category-breakdown:
 *   get:
 *     summary: Get expense category breakdown
 *     tags: [Analytics]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: Category-wise expense breakdown fetched successfully
 *       400:
 *         description: Invalid date filters
 *       401:
 *         description: Unauthorized
 */
router.get("/category-breakdown", getCategoryBreakdown);

/**
 * @swagger
 * /api/analytics/trends:
 *   get:
 *     summary: Get financial trends
 *     tags: [Analytics]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [weekly, monthly]
 *           default: monthly
 *         description: Trend grouping period
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: Financial trends fetched successfully
 *       400:
 *         description: Invalid filters
 *       401:
 *         description: Unauthorized
 */
router.get("/trends", getTrends);

/**
 * @swagger
 * /api/analytics/income-expense:
 *   get:
 *     summary: Get monthly income versus expense comparison
 *     tags: [Analytics]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: Income and expense comparison fetched successfully
 *       400:
 *         description: Invalid date filters
 *       401:
 *         description: Unauthorized
 */
router.get("/income-expense", getIncomeExpense);

module.exports = router;
