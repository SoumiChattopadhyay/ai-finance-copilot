
const analyticsService = require("../services/analyticsService");

// Validate and extract date filters
const getFilters = (query) => {
    const { startDate, endDate, period } = query;

    if (startDate && isNaN(Date.parse(startDate))) {
        throw new Error("Invalid startDate format");
    }

    if (endDate && isNaN(Date.parse(endDate))) {
        throw new Error("Invalid endDate format");
    }

    if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
        throw new Error("startDate cannot be after endDate");
    }

    if (period && !["weekly", "monthly"].includes(period)) {
        throw new Error("Period must be weekly or monthly");
    }

    return { startDate, endDate, period };
};

// Common response handler
const handleAnalyticsRequest = (serviceFunction) => {
    return async (req, res) => {
        try {
            const filters = getFilters(req.query);
            const userId = req.user.userId;

            const data = await serviceFunction(userId, filters);

            return res.status(200).json({
                success: true,
                message: "Analytics data fetched successfully",
                data
            });

        } catch (error) {
            return res.status(400).json({
                success: false,
                message: error.message || "Failed to fetch analytics data"
            });
        }
    };
};

// GET /api/analytics/summary
const getSummary = handleAnalyticsRequest(
    analyticsService.getSummary
);

// GET /api/analytics/category-breakdown
const getCategoryBreakdown = handleAnalyticsRequest(
    analyticsService.getCategoryBreakdown
);

// GET /api/analytics/trends
const getTrends = handleAnalyticsRequest(
    analyticsService.getTrends
);

// GET /api/analytics/income-expense
const getIncomeExpense = handleAnalyticsRequest(
    analyticsService.getIncomeExpense
);

module.exports = {
    getSummary,
    getCategoryBreakdown,
    getTrends,
    getIncomeExpense
};
