import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend
} from "recharts";

import "./IncomeExpenseChart.css";

function IncomeExpenseChart({
    transactions = [],
    isLoading = false,
    period = "monthly",
    onPeriodChange
}) {

    // Convert date into local YYYY-MM-DD format
    const getLocalDateKey = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    // =========================================
    // WEEKLY DATA - LAST 7 DAYS
    // =========================================

    const getWeeklyData = () => {
        const today = new Date();
        const days = [];

        for (let i = 6; i >= 0; i--) {
            const date = new Date(
                today.getFullYear(),
                today.getMonth(),
                today.getDate() - i
            );

            days.push({
                label: date.toLocaleDateString("en-IN", {
                    weekday: "short",
                    day: "numeric"
                }),
                dateKey: getLocalDateKey(date),
                income: 0,
                expenses: 0
            });
        }

        transactions.forEach((transaction) => {

            if (transaction.status !== "Success") return;

            const transactionDate = new Date(
                transaction.transactionDateTime || transaction.date
            );

            if (Number.isNaN(transactionDate.getTime())) return;

            const dateKey = getLocalDateKey(transactionDate);

            const matchingDay = days.find(
                (day) => day.dateKey === dateKey
            );

            if (!matchingDay) return;

            const amount = Number(transaction.amount) || 0;

            if (transaction.type === "Income") {
                matchingDay.income += amount;
            } else if (transaction.type === "Expense") {
                matchingDay.expenses += amount;
            }
        });

        return days;
    };

    // =========================================
    // MONTHLY DATA - LAST 6 MONTHS
    // =========================================

    const getMonthlyData = () => {
        const today = new Date();
        const months = [];

        for (let i = 5; i >= 0; i--) {
            const date = new Date(
                today.getFullYear(),
                today.getMonth() - i,
                1
            );

            months.push({
                label: date.toLocaleDateString("en-IN", {
                    month: "short"
                }),
                year: date.getFullYear(),
                monthIndex: date.getMonth(),
                income: 0,
                expenses: 0
            });
        }

        transactions.forEach((transaction) => {

            if (transaction.status !== "Success") return;

            const transactionDate = new Date(
                transaction.transactionDateTime || transaction.date
            );

            if (Number.isNaN(transactionDate.getTime())) return;

            const matchingMonth = months.find(
                (month) =>
                    month.monthIndex === transactionDate.getMonth() &&
                    month.year === transactionDate.getFullYear()
            );

            if (!matchingMonth) return;

            const amount = Number(transaction.amount) || 0;

            if (transaction.type === "Income") {
                matchingMonth.income += amount;
            } else if (transaction.type === "Expense") {
                matchingMonth.expenses += amount;
            }
        });

        return months;
    };

    // Select data according to selected period
    const chartData =
        period === "weekly"
            ? getWeeklyData()
            : getMonthlyData();

    const hasChartData = chartData.some(
        (item) => item.income > 0 || item.expenses > 0
    );

    // Currency formatter
    const formatCurrency = (value) =>
        `₹${Number(value).toLocaleString("en-IN")}`;

    // Custom Tooltip
    const CustomTooltip = ({ active, payload, label }) => {

        if (!active || !payload || !payload.length) {
            return null;
        }

        return (
            <div className="income-expense-tooltip">

                <p className="tooltip-month">{label}</p>

                {payload.map((item) => (
                    <p
                        key={item.dataKey}
                        style={{ color: item.color }}
                    >
                        {item.name}: {formatCurrency(item.value)}
                    </p>
                ))}

            </div>
        );
    };

    return (
        <section className="income-expense-chart-card">

            {/* Header */}
            <div className="chart-header">

                <div>
                    <h2>Income vs Expenses</h2>

                    <p>
                        {period === "weekly"
                            ? "Daily comparison of your financial activity."
                            : "Monthly comparison of your financial activity."}
                    </p>
                </div>

                {/* Period Filter */}
                <div className="chart-period-filter">

                    <button
                        type="button"
                        className={
                            period === "weekly" ? "active" : ""
                        }
                        onClick={() => onPeriodChange?.("weekly")}
                        aria-pressed={period === "weekly"}
                    >
                        Weekly
                    </button>

                    <button
                        type="button"
                        className={
                            period === "monthly" ? "active" : ""
                        }
                        onClick={() => onPeriodChange?.("monthly")}
                        aria-pressed={period === "monthly"}
                    >
                        Monthly
                    </button>

                </div>

            </div>

            {/* Chart Content */}
            {isLoading ? (

                <div className="chart-message">
                    Loading financial data...
                </div>

            ) : !hasChartData ? (

                <div className="chart-message">
                    No transaction data available.

                    <span>
                        No successful transactions found for this period.
                    </span>
                </div>

            ) : (

                <div className="income-expense-chart">

                    <ResponsiveContainer width="100%" height="100%">

                        <BarChart
                            data={chartData}
                            margin={{
                                top: 15,
                                right: 15,
                                left: 10,
                                bottom: 5
                            }}
                            barGap={8}
                        >

                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                                stroke="#e8e4ef"
                            />

                            <XAxis
                                dataKey="label"
                                tick={{
                                    fill: "#777087",
                                    fontSize: 12
                                }}
                                axisLine={false}
                                tickLine={false}
                            />

                            <YAxis
                                tickFormatter={formatCurrency}
                                tick={{
                                    fill: "#777087",
                                    fontSize: 11
                                }}
                                axisLine={false}
                                tickLine={false}
                                width={85}
                            />

                            <Tooltip content={<CustomTooltip />} />

                            <Legend />

                            <Bar
                                dataKey="income"
                                name="Income"
                                fill="#7045E8"
                                radius={[5, 5, 0, 0]}
                                maxBarSize={35}
                            />

                            <Bar
                                dataKey="expenses"
                                name="Expenses"
                                fill="#A993FF"
                                radius={[5, 5, 0, 0]}
                                maxBarSize={35}
                            />

                        </BarChart>

                    </ResponsiveContainer>

                </div>

            )}

        </section>
    );
}

export default IncomeExpenseChart;