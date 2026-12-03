const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/authMiddleware");
const {processCopilotQuery} = require("../controllers/aiController");

/**
 * @swagger
 * /api/copilot:
 *   post:
 *     summary: Ask the AI Financial Copilot
 *     description: Fetches the authenticated user's transactions and sends them to the AI service to generate a financial response.
 *     tags:
 *       - AI Copilot
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - query
 *             properties:
 *               query:
 *                 type: string
 *                 example: How much did I spend on food?
 *     responses:
 *       200:
 *         description: AI response generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: AI response generated successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     query:
 *                       type: string
 *                       example: How much did I spend on food?
 *                     answer:
 *                       type: string
 *                       example: Your total food expenditure is 800.
 *                     transactionsConsidered:
 *                       type: integer
 *                       example: 10
 *                     totalTransactions:
 *                       type: integer
 *                       example: 10
 *       400:
 *         description: Invalid or missing query
 *       401:
 *         description: Missing or invalid JWT token
 *       502:
 *         description: AI service failure or invalid AI response
 *       504:
 *         description: AI service request timed out
 */
// AI Copilot endpoint
router.post("/", verifyToken, processCopilotQuery);

// Authentication test
router.post("/test", verifyToken, (req, res) => {
    return res.status(200).json({
        success: true,
        message: "Authenticated AI request successful!",
        userId: req.user.userId
    });
});

module.exports = router;