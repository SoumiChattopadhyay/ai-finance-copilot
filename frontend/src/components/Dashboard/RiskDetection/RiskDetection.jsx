import "./RiskDetection.css";

function RiskDetection({
    transactions = [],
    isLoading = false,
    transactionError = "",
    unusualTransactions = [],
    highSpendCategories = [],
    analysisAvailable = false,
}) {
    const successfulTransactions = transactions.filter(
        (transaction) => transaction.status === "Success"
    );

    const totalTransactions = successfulTransactions.length;

    const expenseTransactions = successfulTransactions.filter(
        (transaction) => transaction.type === "Expense"
    );

    const incomeTransactions = successfulTransactions.filter(
        (transaction) => transaction.type === "Income"
    );

    const totalExpenses = expenseTransactions.reduce(
        (total, transaction) =>
            total + Number(transaction.amount || 0),
        0
    );

    const averageExpense =
        expenseTransactions.length > 0
            ? totalExpenses / expenseTransactions.length
            : 0;

    const formatCurrency = (amount) =>
        new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        }).format(Number(amount || 0));

    const formatDate = (date) => {
        if (!date) return "—";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) return "—";

        return parsedDate.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    if (isLoading) {
        return (
            <div className="risk-state-card">
                <div className="risk-loader"></div>
                <h3>Loading transaction data...</h3>
                <p>
                    Please wait while your financial information loads.
                </p>
            </div>
        );
    }

    if (transactionError) {
        return (
            <div className="risk-state-card risk-error">
                <div className="risk-state-icon">!</div>
                <h3>Unable to load transaction data</h3>
                <p>{transactionError}</p>
            </div>
        );
    }

    return (
        <div className="risk-section">

            {/* Heading */}
            <div className="risk-heading">
                <div>
                    <span className="risk-eyebrow">
                        FINANCIAL SECURITY
                    </span>

                    <h2>Risk Detection</h2>

                    <p>
                        Monitor unusual spending patterns and potential
                        financial risks.
                    </p>
                </div>

                <div
                    className={`risk-status-badge ${
                        analysisAvailable ? "connected" : ""
                    }`}
                >
                    <span className="status-dot"></span>

                    {analysisAvailable
                        ? "Analysis Available"
                        : "Analysis API Pending"}
                </div>
            </div>

            {/* Summary Cards */}
            <div className="risk-summary-grid">

                <div className="risk-summary-card">
                    <div className="risk-card-top">
                        <span className="risk-card-icon purple">
                            ↗
                        </span>

                        <span className="risk-card-label">
                            Transactions Analysed
                        </span>
                    </div>

                    <h3>{totalTransactions}</h3>
                    <p>Successful transactions</p>
                </div>

                <div className="risk-summary-card">
                    <div className="risk-card-top">
                        <span className="risk-card-icon orange">
                            ↓
                        </span>

                        <span className="risk-card-label">
                            Expense Transactions
                        </span>
                    </div>

                    <h3>{expenseTransactions.length}</h3>
                    <p>Successful expense transactions</p>
                </div>

                <div className="risk-summary-card">
                    <div className="risk-card-top">
                        <span className="risk-card-icon green">
                            ↑
                        </span>

                        <span className="risk-card-label">
                            Income Transactions
                        </span>
                    </div>

                    <h3>{incomeTransactions.length}</h3>
                    <p>Successful income transactions</p>
                </div>

                <div className="risk-summary-card">
                    <div className="risk-card-top">
                        <span className="risk-card-icon blue">
                            ₹
                        </span>

                        <span className="risk-card-label">
                            Average Expense
                        </span>
                    </div>

                    <h3>{formatCurrency(averageExpense)}</h3>
                    <p>Average successful expense amount</p>
                </div>

            </div>

            {/* Spending Overview */}
            <div className="risk-overview-card">

                <div className="risk-card-heading">
                    <div>
                        <h3>Spending Overview</h3>

                        <p>
                            Summary of your successful expense transactions.
                        </p>
                    </div>

                    <span className="overview-tag">
                        Transaction Data
                    </span>
                </div>

                <div className="spending-overview-content">

                    <div className="spending-total">
                        <span>Total Expenses</span>

                        <h2>{formatCurrency(totalExpenses)}</h2>

                        <p>Based on successful transactions</p>
                    </div>

                    <div className="spending-total">
                        <span>Average Transaction</span>

                        <h2>{formatCurrency(averageExpense)}</h2>

                        <p>Average expense amount</p>
                    </div>

                </div>
            </div>

            {/* Unusual Spending Transactions */}
            <div className="risk-data-card">

                <div className="risk-card-heading">
                    <div>
                        <h3>Unusual Spending Transactions</h3>

                        <p>
                            Transactions identified as unusual by the
                            spending-analysis model.
                        </p>
                    </div>

                    <span className="risk-count-badge">
                        {analysisAvailable
                            ? unusualTransactions.length
                            : "—"}{" "}
                        Flagged
                    </span>
                </div>

                {analysisAvailable && unusualTransactions.length > 0 ? (

                    <div className="risk-table-wrapper">
                        <table className="risk-table">

                            <thead>
                                <tr>
                                    <th>Transaction</th>
                                    <th>Category</th>
                                    <th>Date</th>
                                    <th>Amount</th>
                                    <th>Baseline</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {unusualTransactions.map((item, index) => (
                                    <tr key={item.id || index}>

                                        <td>
                                            {item.description ||
                                                item.merchant ||
                                                "Transaction"}
                                        </td>

                                        <td>{item.category || "—"}</td>

                                        <td>{formatDate(item.date)}</td>

                                        <td className="risk-amount">
                                            {formatCurrency(item.amount)}
                                        </td>

                                        <td>
                                            {formatCurrency(
                                                item.baselineAverage
                                            )}
                                        </td>

                                        <td>
                                            <span className="unusual-badge">
                                                Unusual Spending
                                            </span>
                                        </td>

                                    </tr>
                                ))}
                            </tbody>

                        </table>
                    </div>

                ) : (

                    <div className="risk-placeholder">
                        <div className="placeholder-icon">⌁</div>

                        <h4>
                            {analysisAvailable
                                ? "No unusual transactions found"
                                : "Unusual spending analysis pending"}
                        </h4>

                        <p>
                            {analysisAvailable
                                ? "The analysis did not flag any unusual transactions."
                                : "Flagged transactions will appear here once the ML analysis API is connected."}
                        </p>
                    </div>

                )}

            </div>

            {/* High-Spending Categories */}
            <div className="risk-data-card">

                <div className="risk-card-heading">
                    <div>
                        <h3>High-Spending Categories</h3>

                        <p>
                            Categories identified with unusually high
                            spending compared with their baseline.
                        </p>
                    </div>
                </div>

                {analysisAvailable && highSpendCategories.length > 0 ? (

                    <div className="high-spend-grid">

                        {highSpendCategories.map((category, index) => (
                            <div
                                className="high-spend-card"
                                key={index}
                            >

                                <div className="high-spend-top">
                                    <span className="category-icon">
                                        ₹
                                    </span>

                                    <span className="unusual-badge">
                                        High Spending
                                    </span>
                                </div>

                                <h4>
                                    {category.category || "Other"}
                                </h4>

                                <h3>
                                    {formatCurrency(category.totalSpent)}
                                </h3>

                                <p>
                                    Average benchmark:{" "}
                                    {formatCurrency(
                                        category.averageBenchmark
                                    )}
                                </p>

                            </div>
                        ))}

                    </div>

                ) : (

                    <div className="risk-placeholder">
                        <div className="placeholder-icon">▤</div>

                        <h4>
                            {analysisAvailable
                                ? "No high-spending categories found"
                                : "Category analysis pending"}
                        </h4>

                        <p>
                            Category-level spending insights will appear
                            here when the ML analysis becomes available.
                        </p>
                    </div>

                )}

            </div>

            {/* AI Analysis Information */}
            <div className="risk-analysis-card">

                <div className="analysis-icon">✦</div>

                <div className="analysis-content">
                    <h3>AI Spending Analysis</h3>

                    <p>
                        The spending-analysis model evaluates transaction
                        patterns, identifies unusual expenses, and
                        compares category spending against historical
                        baselines.
                    </p>

                    <div className="analysis-status">
                        <span className="analysis-status-dot"></span>

                        {analysisAvailable
                            ? "Analysis results available"
                            : "Waiting for spending-analysis API integration"}
                    </div>
                </div>

            </div>

        </div>
    );
}

export default RiskDetection;