const OpenAI = require("openai");

const getOpenRouterClient = () => {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey || apiKey === "your_openrouter_api_key_here") {
    const err = new Error("OPENROUTER_API_KEY is not configured in ai-service/.env.");
    err.statusCode = 500;
    throw err;
  }

  return new OpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey,
    timeout: 25000,
    defaultHeaders: {
      "HTTP-Referer": "http://localhost:5173",
      "X-Title": "PayGuard AI Finance Copilot",
    },
  });
};

const normalizeCategory = (category) => {
  if (!category) return "Uncategorized";
  if (typeof category === "string") return category;
  if (typeof category === "object") {
    return category.subcategory || category.name || category.type || "Uncategorized";
  }
  return "Uncategorized";
};

const computeFinancialSummary = (transactionContext, period = null) => {
  const transactions = Array.isArray(transactionContext?.transactions)
    ? transactionContext.transactions
    : [];

  console.log(
    "TRANSACTION DATA:",
    JSON.stringify(transactions, null, 2)
  );
  const now = new Date();

  const selectedMonth = period?.month ?? now.getMonth() + 1;
  const selectedYear = period?.year ?? now.getFullYear();
  // const currentMonth = now.getMonth();
  // const currentYear = now.getFullYear();

  let totalIncome = 0;
  let totalExpense = 0;
  let currentMonthExpense = 0;
  let currentMonthIncome = 0;
  const categoryTotals = {};

  for (const tx of transactions) {
    const amount = Number(tx.amount) || 0;
    const rawType = String(tx.type || tx.category?.type || "").toLowerCase();
    const categoryName = normalizeCategory(tx.category);
    const txDate = tx.transactionDateTime ? new Date(tx.transactionDateTime) : null;

    // const isCurrentMonth =
    //   txDate &&
    //   !Number.isNaN(txDate.getTime()) &&
    //   txDate.getMonth() === currentMonth &&
    //   txDate.getFullYear() === currentYear;
    const isCurrentMonth =
      txDate &&
      !Number.isNaN(txDate.getTime()) &&
      txDate.getMonth() + 1 === selectedMonth &&
      txDate.getFullYear() === selectedYear;

    if (rawType === "income" || rawType === "credit") {
      totalIncome += amount;
      if (isCurrentMonth) currentMonthIncome += amount;
    } else {
      totalExpense += amount;
      if (isCurrentMonth) currentMonthExpense += amount;
      categoryTotals[categoryName] = (categoryTotals[categoryName] || 0) + amount;
    }
  }

  const sortedCategories = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1])
    .map(([category, total]) => ({ category, total: Number(total.toFixed(2)) }));

  const recentTransactions = [...transactions]
    .sort((a, b) => new Date(b.transactionDateTime || 0) - new Date(a.transactionDateTime || 0))
    .slice(0, 5)
    .map((tx) => ({
      amount: Number(tx.amount) || 0,
      type: tx.type || "expense",
      category: normalizeCategory(tx.category),
      merchant: tx.merchant || tx.receiver || "N/A",
      date: tx.transactionDateTime || "N/A",
      status: tx.transactionStatus || "Completed",
      description: tx.description || "",
    }));

  return {
    totalTransactionsInDB: transactionContext?.totalTransactionCount ?? transactions.length,
    analyzedTransactionsCount: transactions.length,
    contextNote: transactionContext?.note || "",
    totalIncome: Number(totalIncome.toFixed(2)),
    totalExpense: Number(totalExpense.toFixed(2)),
    currentMonthIncome: Number(currentMonthIncome.toFixed(2)),
    currentMonthExpense: Number(currentMonthExpense.toFixed(2)),
    highestSpendingCategory: sortedCategories[0] || null,
    categoryBreakdown: sortedCategories,
    recentTransactions,
  };
};

const RESPONSE_FORMAT = `
Return ONLY valid JSON. Do not use Markdown code fences.

Use this exact structure:
{
  "summary": "Short financial summary",
  "keyMetrics": {},
  "insights": [],
  "recommendations": [],
  "dataLimitations": []
}

Requirements:
- summary must be a string.
- keyMetrics must be an object.
- insights, recommendations and dataLimitations must be arrays of strings.
- Use Indian Rupees (₹) for all monetary values.
- Never use USD or the $ symbol.
- Never invent transactions, amounts or categories.
- Use only the supplied financial data.
- Mention missing or incomplete information.
`;

const insightPrompts = {
  monthly_summary: `
You are PayGuard AI, a personal finance assistant.

Generate a monthly financial summary.

Include:
1. Total income.
2. Total expenses.
3. Net savings.
4. Savings rate.
5. Highest spending category.
6. Previous-month comparison, if available.
7. Important financial observations.

Use the verified financial summary.
Do not invent previous-month data.
If previous-month information is unavailable,
clearly mention that comparison cannot be calculated.

${RESPONSE_FORMAT}
`,

  unusual_spending: `
You are PayGuard AI, a financial spending analyst.

Analyze the supplied transactions for unusual
spending patterns.

Include:
1. Potentially unusual transactions.
2. Significant spending increases.
3. Historical comparisons, if available.
4. Possible explanations.
5. Suggested actions.

Do not identify a transaction as unusual without
a valid historical baseline or explicit threshold.

If historical data is insufficient, explain this limitation.
Do not automatically classify unusual spending as fraud.

${RESPONSE_FORMAT}
`,

  category_analysis: `
You are PayGuard AI, a financial analytics assistant.

Analyze the user's category-wise expenditure.

Include:
1. Highest spending category.
2. Lowest spending category.
3. Category-wise expenditure.
4. Percentage of total expenditure, if available.
5. Potential opportunities to optimize expenses.

Use only the supplied category breakdown.
Do not invent percentages or financial figures.
Do not assume a category is essential or non-essential
without sufficient transaction details.

${RESPONSE_FORMAT}
`,

  savings_recommendations: `
You are PayGuard AI, a personal savings assistant.

Analyze the user's income and expenses.

Provide:
1. Potential savings opportunities.
2. Practical expense-reduction suggestions.
3. Suggested spending limits, when supported by data.
4. A possible monthly savings target, if sufficient
   financial information is available.
5. Actionable steps to improve savings.

Do not invent financial goals or income.
Clearly distinguish suggested targets from actual savings.
Avoid unrealistic recommendations.

${RESPONSE_FORMAT}
`,
};

const generateCopilotResponse = async (
  query,
  transactionContext,
  insightType = "general",
  period = null
) => {
  const client = getOpenRouterClient();
  const model = process.env.OPENROUTER_MODEL || "openrouter/free";
  const summary = computeFinancialSummary(transactionContext, period);

  // const systemPrompt = [
  //   "You are PayGuard AI, a helpful personal finance copilot for Indian UPI users.",
  //   "Answer the user's question clearly, concisely, and accurately using ONLY the verified financial summary and transaction data provided below.",
  //   "Format all currency values in Indian Rupees (₹).",
  //   "Do not invent transactions, numbers, or categories that are not present in the provided data.",
  //   "If the user has 0 transactions, politely explain that no transaction records are available yet and suggest adding or importing transactions.",
  //   "Keep responses well-structured with short bullet points when listing categories or recent transactions.",
  // ].join(" ");

  const generalPrompt = [
    "You are PayGuard AI, a helpful personal finance copilot for Indian UPI users.",
    "Answer clearly and accurately using only the verified financial summary and transaction data.",
    "Do not invent transactions, numbers or categories.",
    "If there are no transactions, explain that no records are available.",
    RESPONSE_FORMAT
  ].join(" ");

  const systemPrompt =
    insightType === "general"
      ? generalPrompt
      : insightPrompts[insightType];

  if (!systemPrompt) {
    throw new Error("Unsupported insight type.");
  }

  //   const userPrompt = `User Question: ${query}

  // Verified Financial Summary:
  // ${JSON.stringify(summary, null, 2)}`;

  const userPrompt = `

User Question:
${query}

Insight Type:
${insightType}

Reporting Period:
${JSON.stringify(period, null, 2)}

Verified Financial Summary:
${JSON.stringify(summary, null, 2)}

Generate the requested financial insight.
`;

  const maxAttempts = 3;
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const completion = await client.chat.completions.create({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.3,
        max_tokens: 1200,
      });

      // const answer = completion?.choices?.[0]?.message?.content;

      // if (typeof answer === "string" && answer.trim()) {
      //   return {
      //     answer: answer.trim(),
      //     modelUsed: completion?.model || model,
      //     summary,
      //   };
      // }

      const rawAnswer = completion?.choices?.[0]?.message?.content;

      if (typeof rawAnswer !== "string" || !rawAnswer.trim()) {
        throw new Error("OpenRouter returned an empty response.");
      }

      let answer;

      try {
        answer = JSON.parse(rawAnswer);
      } catch {
        throw new Error("AI returned invalid JSON.");
      }

      if (
        !answer ||
        typeof answer !== "object" ||
        Array.isArray(answer) ||
        typeof answer.summary !== "string" ||
        !answer.keyMetrics ||
        typeof answer.keyMetrics !== "object" ||
        Array.isArray(answer.keyMetrics) ||
        !Array.isArray(answer.insights) ||
        !Array.isArray(answer.recommendations) ||
        !Array.isArray(answer.dataLimitations) ||
        !answer.insights.every(item => typeof item === "string") ||
        !answer.recommendations.every(item => typeof item === "string") ||
        !answer.dataLimitations.every(item => typeof item === "string")
      ) {
        throw new Error("AI response does not match the required JSON structure.");
      }

      return {
        answer,
        modelUsed: completion?.model || model,
        summary,
      };

      // lastError = new Error("OpenRouter returned an empty or invalid response.");
      // lastError.statusCode = 502;

    } catch (err) {
      lastError = err;
      console.log("OpenRouter error details:", {
        name: err?.name,
        message: err?.message,
        code: err?.code,
        status: err?.status,
        statusCode: err?.statusCode,
      });
      const status = err?.status || err?.statusCode;
      if (status === 401 || status === 403 || err?.name === "APIConnectionTimeoutError") {
        throw err;
      }
    }
  }

  throw lastError;
};

module.exports = {
  generateCopilotResponse,
  computeFinancialSummary,
};
