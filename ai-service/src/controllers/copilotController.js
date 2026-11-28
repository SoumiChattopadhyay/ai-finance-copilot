const { generateCopilotResponse } = require("../services/openrouterService");
const { sampleTransactionContext } = require("../data/sampleTransactions");

const handleCopilotQuery = async (req, res) => {
  try {
    const {
      query,
      transactionContext,
      transactions,
      totalTransactionCount,
      useSampleData,
    } = req.body || {};

    if (typeof query !== "string" || !query.trim() || query.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid query (1 to 5000 characters).",
      });
    }

    const hasExplicitContext =
      transactionContext !== undefined && transactionContext !== null;
    const hasTopLevelTransactions = Array.isArray(transactions);

    let effectiveContext;
    let usedSampleData = false;

    if (useSampleData === true && !hasExplicitContext && !hasTopLevelTransactions) {
      effectiveContext = sampleTransactionContext;
      usedSampleData = true;
    } else if (hasExplicitContext) {
      effectiveContext = transactionContext;
    } else if (hasTopLevelTransactions) {
      effectiveContext = {
        transactions,
        totalTransactionCount:
          typeof totalTransactionCount === "number"
            ? totalTransactionCount
            : transactions.length,
      };
    } else {
      effectiveContext = sampleTransactionContext;
      usedSampleData = true;
    }

    const result = await generateCopilotResponse(query.trim(), effectiveContext);

    return res.status(200).json({
      success: true,
      answer: result.answer,
      data: {
        query: query.trim(),
        answer: result.answer,
        model: result.modelUsed,
        usedSampleData,
        analyzedTransactions: result.summary.analyzedTransactionsCount,
      },
    });
  } catch (error) {
    console.error("AI Service Error:", error?.message || error);

    if (error?.name === "APIConnectionTimeoutError" || error?.code === "ETIMEDOUT") {
      return res.status(504).json({
        success: false,
        message: "OpenRouter API request timed out.",
      });
    }

    const status = error?.status || error?.statusCode;
    if (status === 401 || status === 403) {
      return res.status(502).json({
        success: false,
        message: "AI provider authentication failed. Check OPENROUTER_API_KEY.",
      });
    }

    if (status === 429) {
      return res.status(429).json({
        success: false,
        message: "AI provider rate limit reached. Please try again shortly.",
      });
    }

    return res.status(status && status >= 400 && status < 600 ? status : 502).json({
      success: false,
      message: error?.message || "Failed to generate AI response.",
    });
  }
};

module.exports = { handleCopilotQuery };
