import "./FinancialSummary.css";

function FinancialSummary({
    totalBalance,
    totalIncome,
    totalExpenses,
    monthlySavings
}) {
    const formatCurrency = (amount) => {
        const value = Number(amount) || 0;

        return `${value < 0 ? "-₹" : "₹"}${Math.abs(value).toLocaleString(
            "en-IN",
            { maximumFractionDigits: 2 }
        )}`;
    };

    const summaryItems = [
        {
            title: "Total Income",
            value: formatCurrency(totalIncome),
            description: "Total recorded income",
            className: "income",
            icon: "↗"
        },
        {
            title: "Total Expenses",
            value: formatCurrency(totalExpenses),
            description: "Total recorded expenses",
            className: "expenses",
            icon: "↘"
        },
        {
            title: "Balance",
            value: formatCurrency(totalBalance),
            description: "Net balance across transactions",
            className: "balance",
            icon: "₹"
        },
        {
            title: "Savings",
            value: formatCurrency(monthlySavings),
            description: "Net savings this month",
            className: "savings",
            icon: "✦"
        }
    ];

    return (
        <section className="financial-summary-grid">

            {summaryItems.map((item) => (

                <div
                    className={`financial-summary-card ${item.className}`}
                    key={item.title}
                >
                    <div className="summary-card-top">
                        <p className="summary-title">
                            {item.title}
                        </p>

                        <span className="summary-icon">
                            {item.icon}
                        </span>
                    </div>

                    <h2 className="summary-value">
                        {item.value}
                    </h2>

                    <span className="summary-description">
                        {item.description}
                    </span>

                </div>

            ))}

        </section>
    );
}

export default FinancialSummary;