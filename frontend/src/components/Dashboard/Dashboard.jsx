import { useState, useEffect } from "react";
import { useNavigate, NavLink } from "react-router-dom";
import { transactionAPI } from "../../services/api";

import TransactionList from "../Transactions/TransactionList";
import TransactionForm from "../Transactions/TransactionForm";
import ImportTransactions from "../Transactions/ImportTransactions";

import FinancialSummary from "./Analytics/FinancialSummary";
import IncomeExpenseChart from "./Analytics/IncomeExpenseChart";
import ExpenseCategoryChart from "./Analytics/ExpenseCategoryChart";
import MonthlyTrendChart from "./Analytics/MonthlyTrendChart";

import RiskDetection from "./RiskDetection/RiskDetection";

import "./Dashboard.css";

function Dashboard() {
    const navigate = useNavigate();

    const [transactions, setTransactions] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    // Weekly / Monthly chart filter
    const [chartPeriod, setChartPeriod] = useState("monthly");

    // Format transaction data received from backend
    const formatTransaction = (t) => {
        const transactionDate = new Date(t.transactionDateTime);

        return {
            ...t,
            id: t._id,
            category: t.category?.subcategory || "Other Expense",
            type:
                t.category?.type === "Income"
                    ? "Income"
                    : "Expense",
            date: Number.isNaN(transactionDate.getTime())
                ? ""
                : transactionDate.toISOString().slice(0, 10),
            status: t.transactionStatus,
        };
    };

    // Logout
    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        navigate("/login", { replace: true });
    };

    // Fetch transactions from backend
    useEffect(() => {
        const fetchTransactions = async () => {
            try {
                setIsLoading(true);
                setError("");

                const response = await transactionAPI.getAll();

                if (!response.success || !Array.isArray(response.data)) {
                    throw new Error("Invalid transaction data received.");
                }

                const formattedTransactions = response.data.map(
                    formatTransaction
                );

                setTransactions(formattedTransactions);

            } catch (err) {
                setError(
                    err.message || "Failed to fetch transactions."
                );
            } finally {
                setIsLoading(false);
            }
        };

        fetchTransactions();
    }, []);

    // Add transaction
    const addTransaction = async (newTransaction) => {
        const response = await transactionAPI.create(newTransaction);

        const formattedTransaction = formatTransaction(response.data);

        setTransactions((prev) => [
            formattedTransaction,
            ...prev,
        ]);
    };

    // Delete transaction
    const deleteTransaction = async (id) => {
        await transactionAPI.delete(id);

        setTransactions((prev) =>
            prev.filter((transaction) => transaction.id !== id)
        );
    };

    // Update transaction
    const updateTransaction = async (updatedTransaction) => {
        const payload = {
            amount: Number(updatedTransaction.amount),

            type:
                updatedTransaction.type === "Income"
                    ? "Credit"
                    : "Debit",

            category: {
                type:
                    updatedTransaction.type === "Income"
                        ? "Income"
                        : "Expenses",
                subcategory: updatedTransaction.category,
            },

            paymentMethod: updatedTransaction.paymentMethod,

            transactionDateTime: new Date(
                `${updatedTransaction.date}T12:00:00`
            ).toISOString(),

            transactionStatus: updatedTransaction.status,
            description: updatedTransaction.description,
            merchant: updatedTransaction.merchant || "",
            receiver: updatedTransaction.receiver || "",
        };

        const response = await transactionAPI.update(
            updatedTransaction.id,
            payload
        );

        const formattedTransaction = formatTransaction(response.data);

        setTransactions((prev) =>
            prev.map((transaction) =>
                transaction.id === updatedTransaction.id
                    ? formattedTransaction
                    : transaction
            )
        );
    };

    // =========================================
    // FINANCIAL SUMMARY CALCULATIONS
    // =========================================

    // Include successful transactions only
    const successfulTransactions = transactions.filter(
        (transaction) => transaction.status === "Success"
    );

    // Total income
    const totalIncome = successfulTransactions
        .filter((transaction) => transaction.type === "Income")
        .reduce(
            (sum, transaction) =>
                sum + Number(transaction.amount || 0),
            0
        );

    // Total expenses
    const totalExpenses = successfulTransactions
        .filter((transaction) => transaction.type === "Expense")
        .reduce(
            (sum, transaction) =>
                sum + Number(transaction.amount || 0),
            0
        );

    // Overall balance
    const balance = totalIncome - totalExpenses;

    // Current month's transactions
    const today = new Date();

    const currentMonthTransactions = successfulTransactions.filter(
        (transaction) => {
            const transactionDate = new Date(
                transaction.transactionDateTime || transaction.date
            );

            return (
                !Number.isNaN(transactionDate.getTime()) &&
                transactionDate.getMonth() === today.getMonth() &&
                transactionDate.getFullYear() === today.getFullYear()
            );
        }
    );

    // Current month's income
    const monthlyIncome = currentMonthTransactions
        .filter((transaction) => transaction.type === "Income")
        .reduce(
            (sum, transaction) =>
                sum + Number(transaction.amount || 0),
            0
        );

    // Current month's expenses
    const monthlyExpenses = currentMonthTransactions
        .filter((transaction) => transaction.type === "Expense")
        .reduce(
            (sum, transaction) =>
                sum + Number(transaction.amount || 0),
            0
        );

    // Monthly savings
    const monthlySavings = monthlyIncome - monthlyExpenses;

    // =========================================
    // CSV UPLOAD
    // =========================================

    const uploadTransactions = async (file) => {
        const response = await transactionAPI.uploadCSV(file);

        const transactionsResponse = await transactionAPI.getAll();

        if (!Array.isArray(transactionsResponse.data)) {
            throw new Error(
                "Unable to refresh transactions after CSV upload."
            );
        }

        const formattedTransactions = transactionsResponse.data.map(
            formatTransaction
        );

        setTransactions(formattedTransactions);

        return response;
    };

    // =========================================
    // DASHBOARD UI
    // =========================================

    return (
        <div className="dashboard-layout">

            {/* Sidebar */}
            <aside className="dashboard-sidebar">

                <h2 className="brand">PayGuard AI</h2>

                <p className="sidebar-label">MAIN MENU</p>

                <a className="sidebar-link active" href="#overview">
                    Overview
                </a>

                <a className="sidebar-link" href="#transactions">
                    Transactions
                </a>

                <a className="sidebar-link" href="#analytics">
                    Analytics
                </a>

                <a className="sidebar-link" href="#fraud">
                    Risk Detection
                </a>

                <NavLink
                    to="/copilot"
                    className={({ isActive }) =>
                        `sidebar-link ${isActive ? "active" : ""}`
                    }
                >
                    ✦ AI Copilot
                </NavLink>

                <div className="sidebar-bottom">
                    <p>Personal Finance</p>
                    <small>PayGuard AI Dashboard</small>
                </div>

            </aside>

            {/* Main Dashboard */}
            <main className="dashboard-main">

                {/* Top Navigation */}
                <header className="dashboard-topbar">

                    <div>
                        <h2>Overview</h2>
                        <p>Manage your finances in one place.</p>
                    </div>

                    <div className="dashboard-user-actions">

                        <div className="profile-avatar">U</div>

                        <button
                            type="button"
                            className="logout-button"
                            onClick={handleLogout}
                        >
                            Logout
                        </button>

                    </div>

                </header>

                {/* Welcome Section */}
                <section
                    className="welcome-section"
                    id="overview"
                >
                    <h1>Welcome to PayGuard AI</h1>

                    <p>
                        Here's an overview of your financial activity.
                    </p>
                </section>

                {/* Financial Summary */}
                <FinancialSummary
                    totalBalance={balance}
                    totalIncome={totalIncome}
                    totalExpenses={totalExpenses}
                    monthlySavings={monthlySavings}
                />

                {/* Financial Analytics */}
                <section
                    className="financial-analytics-grid"
                    id="analytics"
                >

                    <IncomeExpenseChart
                        transactions={transactions}
                        isLoading={isLoading}
                        period={chartPeriod}
                        onPeriodChange={setChartPeriod}
                    />

                    <ExpenseCategoryChart
                        transactions={transactions}
                        isLoading={isLoading}
                    />

                </section>

                {/* Monthly Financial Trends */}
                <MonthlyTrendChart
                    transactions={transactions}
                    isLoading={isLoading}
                />

                {/* ================================= */}
                {/* RISK DETECTION SECTION            */}
                {/* ================================= */}

                <section id="fraud" className="risk-detection-section">

                    <RiskDetection
                        transactions={transactions}
                        isLoading={isLoading}
                        transactionError={error}
                    />

                </section>

                {/* Transaction Management */}
                <section className="transaction-workspace">

                    <div className="workspace-card">
                        <TransactionForm
                            onAddTransaction={addTransaction}
                        />
                    </div>

                    <div className="workspace-card">
                        <ImportTransactions
                            onUpload={uploadTransactions}
                        />
                    </div>

                </section>

                {/* Transaction List */}
                <section
                    className="workspace-card transaction-list-card"
                    id="transactions"
                >
                    <TransactionList
                        transactions={transactions}
                        onDeleteTransaction={deleteTransaction}
                        onUpdateTransaction={updateTransaction}
                        isLoading={isLoading}
                        error={error}
                    />
                </section>

            </main>

        </div>
    );
}

export default Dashboard;