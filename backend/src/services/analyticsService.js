
const mongoose = require("mongoose");
const Transaction = require("../../models/Transaction");

// Common filter for authenticated user's successful transactions
const getBaseMatch = (userId, filters = {}) => {
    const match = {
        userId: new mongoose.Types.ObjectId(userId),
        transactionStatus: "Success"
    };

    if (filters.startDate || filters.endDate) {
        match.transactionDateTime = {};

        if (filters.startDate) {
            match.transactionDateTime.$gte = new Date(filters.startDate);
        }

        if (filters.endDate) {
            const endDate = new Date(filters.endDate);
            endDate.setHours(23, 59, 59, 999);
            match.transactionDateTime.$lte = endDate;
        }
    }

    return match;
};

// 1. Financial Summary
const getSummary = async (userId, filters = {}) => {
    const result = await Transaction.aggregate([
        { $match: getBaseMatch(userId, filters) },
        {
            $group: {
                _id: null,

                totalIncome: {
                    $sum: {
                        $cond: [
                            { $eq: ["$category.type", "Income"] },
                            "$amount",
                            0
                        ]
                    }
                },

                totalExpenses: {
                    $sum: {
                        $cond: [
                            { $eq: ["$category.type", "Expenses"] },
                            "$amount",
                            0
                        ]
                    }
                },

                totalTransactions: { $sum: 1 }
            }
        }
    ]);

    const income = result[0]?.totalIncome || 0;
    const expenses = result[0]?.totalExpenses || 0;
    const netSavings = income - expenses;

    return {
        totalIncome: income,
        totalExpenses: expenses,
        balance: netSavings,
        savings: Math.max(netSavings, 0),
        savingsRate: income > 0
            ? Number(((netSavings / income) * 100).toFixed(2))
            : 0,
        totalTransactions: result[0]?.totalTransactions || 0
    };
};

// 2. Category-wise Expense Breakdown
const getCategoryBreakdown = async (userId, filters = {}) => {
    const result = await Transaction.aggregate([
        {
            $match: {
                ...getBaseMatch(userId, filters),
                "category.type": "Expenses"
            }
        },
        {
            $group: {
                _id: "$category.subcategory",
                totalAmount: { $sum: "$amount" },
                transactionCount: { $sum: 1 }
            }
        },
        { $sort: { totalAmount: -1 } }
    ]);

    const totalExpenses = result.reduce(
        (sum, item) => sum + item.totalAmount,
        0
    );

    return result.map(item => ({
        category: item._id,
        totalAmount: item.totalAmount,
        transactionCount: item.transactionCount,
        percentage: totalExpenses > 0
            ? Number(((item.totalAmount / totalExpenses) * 100).toFixed(2))
            : 0
    }));
};

// 3. Monthly / Weekly Financial Trends
const getTrends = async (userId, filters = {}) => {
    const period = filters.period === "weekly" ? "weekly" : "monthly";

    const groupId = period === "weekly"
        ? {
            year: { $isoWeekYear: "$transactionDateTime" },
            week: { $isoWeek: "$transactionDateTime" }
        }
        : {
            year: { $year: "$transactionDateTime" },
            month: { $month: "$transactionDateTime" }
        };

    const result = await Transaction.aggregate([
        { $match: getBaseMatch(userId, filters) },
        {
            $group: {
                _id: groupId,

                income: {
                    $sum: {
                        $cond: [
                            { $eq: ["$category.type", "Income"] },
                            "$amount",
                            0
                        ]
                    }
                },

                expenses: {
                    $sum: {
                        $cond: [
                            { $eq: ["$category.type", "Expenses"] },
                            "$amount",
                            0
                        ]
                    }
                }
            }
        },
        { $sort: { "_id.year": 1, "_id.month": 1, "_id.week": 1 } }
    ]);

    return result.map(item => ({
        year: item._id.year,
        period: period === "weekly"
            ? `Week ${item._id.week}`
            : `${item._id.year}-${String(item._id.month).padStart(2, "0")}`,
        income: item.income,
        expenses: item.expenses,
        netSavings: item.income - item.expenses
    }));
};

// 4. Income vs Expense Comparison
const getIncomeExpense = async (userId, filters = {}) => {
    const result = await Transaction.aggregate([
        { $match: getBaseMatch(userId, filters) },
        {
            $group: {
                _id: {
                    year: { $year: "$transactionDateTime" },
                    month: { $month: "$transactionDateTime" }
                },

                income: {
                    $sum: {
                        $cond: [
                            { $eq: ["$category.type", "Income"] },
                            "$amount",
                            0
                        ]
                    }
                },

                expenses: {
                    $sum: {
                        $cond: [
                            { $eq: ["$category.type", "Expenses"] },
                            "$amount",
                            0
                        ]
                    }
                }
            }
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } }
    ]);

    return result.map(item => ({
        year: item._id.year,
        month: item._id.month,
        monthLabel: new Date(
            item._id.year,
            item._id.month - 1
        ).toLocaleString("en-US", { month: "short" }),
        income: item.income,
        expenses: item.expenses
    }));
};

module.exports = {
    getSummary,
    getCategoryBreakdown,
    getTrends,
    getIncomeExpense
};
