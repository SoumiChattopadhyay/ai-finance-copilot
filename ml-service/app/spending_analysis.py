from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

import numpy as np
import pandas as pd


def _parse_dt(value: Any) -> pd.Timestamp:
    if isinstance(value, pd.Timestamp):
        ts = value
    elif isinstance(value, datetime):
        ts = pd.Timestamp(value)
    else:
        ts = pd.to_datetime(value, utc=True, errors="coerce")

    if pd.isna(ts):
        return pd.Timestamp.now(tz=timezone.utc)
    if ts.tzinfo is None:
        return ts.tz_localize(timezone.utc)
    return ts.tz_convert(timezone.utc)


def _extract_subcategory(row: dict[str, Any]) -> str:
    cat = row.get("category")
    if isinstance(cat, dict):
        sub = cat.get("subcategory") or cat.get("type")
        if sub:
            return str(sub).strip()
    elif isinstance(cat, str) and cat.strip():
        return cat.strip()
    return "Uncategorized"


def _is_expense(row: dict[str, Any]) -> bool:
    tx_type = str(row.get("type", "")).strip().lower()
    if tx_type == "debit":
        return True
    cat = row.get("category")
    if isinstance(cat, dict):
        cat_type = str(cat.get("type", "")).strip().lower()
        if cat_type in {"expenses", "expense"}:
            return True
    return False


def analyze_spending(transactions: list[dict[str, Any]], spike_multiplier: float = 1.5) -> dict[str, Any]:
    if not transactions:
        return {
            "status": "empty",
            "summary_metrics": {
                "total_transactions": 0,
                "expense_transactions": 0,
                "total_expense_amount": 0.0,
                "average_transaction_amount": 0.0,
                "median_transaction_amount": 0.0,
                "average_expense_amount": 0.0,
            },
            "frequency": {
                "active_days": 0,
                "span_days": 0,
                "avg_transactions_per_day": 0.0,
                "avg_transactions_per_week": 0.0,
                "avg_transactions_per_month": 0.0,
            },
            "baselines": {
                "expense_baseline_amount": 0.0,
                "expense_std_deviation": 0.0,
                "anomaly_threshold_amount": 0.0,
                "weekly_spending_baseline": 0.0,
                "monthly_spending_baseline": 0.0,
            },
            "category_averages": [],
            "period_baselines": {
                "weekly": [],
                "monthly": [],
            },
            "unusual_spending": {
                "flagged_count": 0,
                "transactions": [],
                "high_spend_categories": [],
            },
        }

    records: list[dict[str, Any]] = []
    for idx, tx in enumerate(transactions):
        try:
            amount = float(tx.get("amount", 0.0))
        except (TypeError, ValueError):
            amount = 0.0

        ts = _parse_dt(tx.get("transactionDateTime") or tx.get("date") or tx.get("createdAt"))
        records.append(
            {
                "id": str(tx.get("_id") or tx.get("id") or f"tx_{idx}"),
                "amount": max(amount, 0.0),
                "is_expense": _is_expense(tx),
                "category": _extract_subcategory(tx),
                "paymentMethod": str(tx.get("paymentMethod") or "Unknown"),
                "description": str(tx.get("description") or tx.get("merchant") or ""),
                "timestamp": ts,
                "day": ts.strftime("%Y-%m-%d"),
                "week": f"{ts.isocalendar().year}-W{ts.isocalendar().week:02d}",
                "month": ts.strftime("%Y-%m"),
            }
        )

    df = pd.DataFrame(records)
    expenses_df = df[df["is_expense"]].copy()

    total_tx_count = int(len(df))
    expense_tx_count = int(len(expenses_df))
    total_expense_amount = float(expenses_df["amount"].sum()) if expense_tx_count else 0.0

    avg_tx_amount = float(df["amount"].mean()) if total_tx_count else 0.0
    median_tx_amount = float(df["amount"].median()) if total_tx_count else 0.0
    avg_expense_amount = float(expenses_df["amount"].mean()) if expense_tx_count else 0.0
    std_expense_amount = float(expenses_df["amount"].std(ddof=1)) if expense_tx_count > 1 else 0.0

    # Frequency metrics
    active_days = int(df["day"].nunique())
    min_ts = df["timestamp"].min()
    max_ts = df["timestamp"].max()
    span_days = max(int((max_ts.normalize() - min_ts.normalize()).days) + 1, 1)
    avg_tx_per_day = round(total_tx_count / span_days, 2)
    avg_tx_per_week = round(total_tx_count / max(span_days / 7.0, 1.0), 2)
    avg_tx_per_month = round(total_tx_count / max(df["month"].nunique(), 1), 2)

    # Weekly & monthly baselines on expense transactions
    if expense_tx_count:
        weekly_grp = (
            expenses_df.groupby("week", as_index=False)["amount"]
            .agg(total_spent="sum", tx_count="count")
            .sort_values("week")
        )
        monthly_grp = (
            expenses_df.groupby("month", as_index=False)["amount"]
            .agg(total_spent="sum", tx_count="count")
            .sort_values("month")
        )
        weekly_baseline = float(weekly_grp["total_spent"].mean())
        monthly_baseline = float(monthly_grp["total_spent"].mean())
        weekly_records = [
            {
                "week": r["week"],
                "total_spent": round(float(r["total_spent"]), 2),
                "tx_count": int(r["tx_count"]),
                "vs_baseline_ratio": round(float(r["total_spent"]) / weekly_baseline, 2) if weekly_baseline > 0 else 0.0,
            }
            for _, r in weekly_grp.iterrows()
        ]
        monthly_records = [
            {
                "month": r["month"],
                "total_spent": round(float(r["total_spent"]), 2),
                "tx_count": int(r["tx_count"]),
                "vs_baseline_ratio": round(float(r["total_spent"]) / monthly_baseline, 2) if monthly_baseline > 0 else 0.0,
            }
            for _, r in monthly_grp.iterrows()
        ]
    else:
        weekly_baseline = 0.0
        monthly_baseline = 0.0
        weekly_records = []
        monthly_records = []

    # Baseline & anomaly threshold
    if expense_tx_count > 1 and std_expense_amount > 0:
        anomaly_threshold = avg_expense_amount + (spike_multiplier * std_expense_amount)
    else:
        anomaly_threshold = avg_expense_amount * spike_multiplier

    # Category-wise averages
    category_averages: list[dict[str, Any]] = []
    high_spend_categories: list[dict[str, Any]] = []
    if expense_tx_count and total_expense_amount > 0:
        cat_grp = (
            expenses_df.groupby("category", as_index=False)["amount"]
            .agg(total_spent="sum", avg_spent="mean", tx_count="count")
            .sort_values("total_spent", ascending=False)
        )
        avg_category_total = float(cat_grp["total_spent"].mean())
        for _, r in cat_grp.iterrows():
            cat_total = float(r["total_spent"])
            cat_avg = float(r["avg_spent"])
            share_pct = round((cat_total / total_expense_amount) * 100.0, 2)
            entry = {
                "category": r["category"],
                "total_spent": round(cat_total, 2),
                "average_spent": round(cat_avg, 2),
                "tx_count": int(r["tx_count"]),
                "share_percent": share_pct,
            }
            category_averages.append(entry)
            if avg_category_total > 0 and cat_total >= avg_category_total * spike_multiplier:
                high_spend_categories.append(
                    {
                        **entry,
                        "category_average_benchmark": round(avg_category_total, 2),
                        "spike_ratio": round(cat_total / avg_category_total, 2),
                    }
                )

    # Unusual high spending transactions
    flagged_txs: list[dict[str, Any]] = []
    if expense_tx_count and anomaly_threshold > 0:
        outliers = expenses_df[expenses_df["amount"] > anomaly_threshold].sort_values("amount", ascending=False)
        for _, r in outliers.iterrows():
            amt = float(r["amount"])
            z_score = (
                round((amt - avg_expense_amount) / std_expense_amount, 2)
                if std_expense_amount > 0
                else None
            )
            flagged_txs.append(
                {
                    "id": r["id"],
                    "amount": round(amt, 2),
                    "category": r["category"],
                    "description": r["description"],
                    "date": r["timestamp"].isoformat(),
                    "baseline_average": round(avg_expense_amount, 2),
                    "threshold": round(anomaly_threshold, 2),
                    "ratio_to_average": round(amt / avg_expense_amount, 2) if avg_expense_amount > 0 else 0.0,
                    "z_score": z_score,
                }
            )

    return {
        "status": "ok",
        "summary_metrics": {
            "total_transactions": total_tx_count,
            "expense_transactions": expense_tx_count,
            "total_expense_amount": round(total_expense_amount, 2),
            "average_transaction_amount": round(avg_tx_amount, 2),
            "median_transaction_amount": round(median_tx_amount, 2),
            "average_expense_amount": round(avg_expense_amount, 2),
        },
        "frequency": {
            "active_days": active_days,
            "span_days": span_days,
            "avg_transactions_per_day": avg_tx_per_day,
            "avg_transactions_per_week": avg_tx_per_week,
            "avg_transactions_per_month": avg_tx_per_month,
        },
        "baselines": {
            "expense_baseline_amount": round(avg_expense_amount, 2),
            "expense_std_deviation": round(std_expense_amount, 2),
            "anomaly_threshold_amount": round(anomaly_threshold, 2),
            "weekly_spending_baseline": round(weekly_baseline, 2),
            "monthly_spending_baseline": round(monthly_baseline, 2),
        },
        "category_averages": category_averages,
        "period_baselines": {
            "weekly": weekly_records,
            "monthly": monthly_records,
        },
        "unusual_spending": {
            "flagged_count": len(flagged_txs),
            "transactions": flagged_txs,
            "high_spend_categories": high_spend_categories,
        },
    }
