import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { copilotAPI } from "../../services/api";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import "./Chat.css";

function Chat() {
    const navigate = useNavigate();

    // Store chat messages
    const [messages, setMessages] = useState([
        {
            id: "welcome",
            role: "assistant",
            content:
                "Hello! I'm your AI Finance Copilot. Ask me anything about your transactions, expenses, savings, or financial risks.",
        },
    ]);

    // Input field
    const [input, setInput] = useState("");

    // Loading and error states
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const messagesEndRef = useRef(null);

    // Automatically scroll to the latest message
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth",
        });
    }, [messages, loading]);

    // Send message to backend API
    const sendMessage = async (query) => {
        const trimmedQuery = query.trim();

        if (!trimmedQuery || loading) return;

        if (trimmedQuery.length > 5000) {
            setError("Message cannot exceed 5000 characters.");
            return;
        }

        // Display user's message
        const userMessage = {
            id: `${Date.now()}-user`,
            role: "user",
            content: trimmedQuery,
        };

        setMessages((prev) => [...prev, userMessage]);

        setInput("");
        setError("");
        setLoading(true);

        try {
            // Send question to existing backend API
            const response = await copilotAPI.sendMessage(trimmedQuery);

            if (!response.success) {
                throw new Error(
                    response.message || "Unable to generate AI response."
                );
            }

            // Extract AI answer
            const answer = response.data?.answer;

            if (typeof answer !== "string" || !answer.trim()) {
                throw new Error("AI returned an invalid response.");
            }

            // Display AI response
            const aiMessage = {
                id: `${Date.now()}-assistant`,
                role: "assistant",
                content: answer,
            };

            setMessages((prev) => [...prev, aiMessage]);

        } catch (err) {
            setError(
                err.message || "Something went wrong. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    // Handle input form submission
    const handleSendMessage = (e) => {
        e.preventDefault();
        sendMessage(input);
    };

    return (
        <div className="chat-page">

            <div className="chat-container">

                {/* Chat Header */}
                <header className="chat-header">

                    <button
                        type="button"
                        className="chat-back-button"
                        onClick={() => navigate("/dashboard")}
                    >
                        ← Dashboard
                    </button>

                    <div className="chat-heading">

                        <div className="chat-header-icon">
                            ✦
                        </div>

                        <div>
                            <h1>AI Finance Copilot</h1>
                            <p>
                                Your personal AI-powered financial assistant
                            </p>
                        </div>

                    </div>

                    <span className="chat-status">
                        <span className="status-dot"></span>
                        AI Assistant
                    </span>

                </header>

                {/* Chat Messages */}
                <div
                    className="chat-messages"
                    aria-live="polite"
                >

                    {/* Display User and AI Messages */}
                    {messages.map((message) => (

                        <div
                            key={message.id}
                            className={`message-row ${message.role}`}
                        >

                            {/* AI Avatar */}
                            {message.role === "assistant" && (
                                <div className="message-avatar ai-avatar">
                                    ✦
                                </div>
                            )}

                            {/* Message Bubble */}
                            <div
                                className={`message-bubble ${message.role}-bubble`}
                            >

                                <span className="message-sender">
                                    {message.role === "user"
                                        ? "You"
                                        : "AI Copilot"}
                                </span>

                                {/* Markdown Formatting for AI Responses */}
                                {message.role === "assistant" ? (
                                    <div className="message-content">
                                        <ReactMarkdown
                                            remarkPlugins={[remarkGfm]}
                                        >
                                            {message.content}
                                        </ReactMarkdown>
                                    </div>
                                ) : (
                                    <p>{message.content}</p>
                                )}

                            </div>

                            {/* User Avatar */}
                            {message.role === "user" && (
                                <div className="message-avatar user-avatar">
                                    You
                                </div>
                            )}

                        </div>

                    ))}

                    {/* Suggested Questions */}
                    {messages.length === 1 && !loading && (

                        <section className="suggested-questions">

                            <div className="suggested-heading">
                                <h3>What would you like to know?</h3>

                                <p>
                                    Try asking your AI Finance Copilot
                                </p>
                            </div>

                            <div className="suggestion-grid">

                                {/* Monthly Spending */}
                                <button
                                    type="button"
                                    className="suggestion-card"
                                    disabled={loading}
                                    onClick={() =>
                                        sendMessage(
                                            "How much did I spend this month?"
                                        )
                                    }
                                >
                                    <span className="suggestion-icon">
                                        💰
                                    </span>

                                    <span>
                                        <strong>Monthly Spending</strong>

                                        <small>
                                            How much did I spend this month?
                                        </small>
                                    </span>

                                    <span className="suggestion-arrow">
                                        ↗
                                    </span>
                                </button>

                                {/* Spending Analysis */}
                                <button
                                    type="button"
                                    className="suggestion-card"
                                    disabled={loading}
                                    onClick={() =>
                                        sendMessage(
                                            "What is my highest spending category?"
                                        )
                                    }
                                >
                                    <span className="suggestion-icon">
                                        📊
                                    </span>

                                    <span>
                                        <strong>Spending Analysis</strong>

                                        <small>
                                            Find my highest spending category
                                        </small>
                                    </span>

                                    <span className="suggestion-arrow">
                                        ↗
                                    </span>
                                </button>

                                {/* Recent Transactions */}
                                <button
                                    type="button"
                                    className="suggestion-card"
                                    disabled={loading}
                                    onClick={() =>
                                        sendMessage(
                                            "Summarize my recent transactions."
                                        )
                                    }
                                >
                                    <span className="suggestion-icon">
                                        🧾
                                    </span>

                                    <span>
                                        <strong>Recent Transactions</strong>

                                        <small>
                                            Summarize my recent transactions
                                        </small>
                                    </span>

                                    <span className="suggestion-arrow">
                                        ↗
                                    </span>
                                </button>

                                {/* Food Expenses */}
                                <button
                                    type="button"
                                    className="suggestion-card"
                                    disabled={loading}
                                    onClick={() =>
                                        sendMessage(
                                            "How much did I spend on food?"
                                        )
                                    }
                                >
                                    <span className="suggestion-icon">
                                        🍔
                                    </span>

                                    <span>
                                        <strong>Food Expenses</strong>

                                        <small>
                                            Check my food spending
                                        </small>
                                    </span>

                                    <span className="suggestion-arrow">
                                        ↗
                                    </span>
                                </button>

                            </div>

                        </section>

                    )}

                    {/* Loading Indicator */}
                    {loading && (

                        <div className="message-row assistant">

                            <div className="message-avatar ai-avatar">
                                ✦
                            </div>

                            <div className="message-bubble ai-bubble">

                                <span className="message-sender">
                                    AI Copilot
                                </span>

                                <div className="typing-indicator">

                                    <span></span>
                                    <span></span>
                                    <span></span>

                                    <small>
                                        AI is thinking...
                                    </small>

                                </div>

                            </div>

                        </div>

                    )}

                    <div ref={messagesEndRef}></div>

                </div>

                {/* Error Message */}
                {error && (
                    <div className="chat-error" role="alert">
                        ⚠ {error}
                    </div>
                )}

                {/* Message Input and Send Button */}
                <form
                    className="chat-input-area"
                    onSubmit={handleSendMessage}
                >

                    <input
                        type="text"
                        placeholder="Ask anything about your finances..."
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        maxLength={5000}
                        disabled={loading}
                    />

                    <button
                        type="submit"
                        disabled={!input.trim() || loading}
                    >
                        {loading ? "Sending..." : "Send ➤"}
                    </button>

                </form>

                {/* Footer */}
                <p className="chat-footer">
                    AI-generated financial insights. Verify important
                    financial decisions independently.
                </p>

            </div>

        </div>
    );
}

export default Chat;