from datetime import datetime, timezone
import math
from typing import Any
from pydantic import BaseModel, Field


class RiskAnalysisRequest(BaseModel):
    transactions: list[dict[str, Any]] = Field(default_factory=list)
    user_id: str | None = None
    high_amount_multiplier: float = Field(default=2.0, gt=0.5, le=20.0)


class RiskFactor(BaseModel):
    code: str
    label: str
    detail: str


class TransactionRiskItem(BaseModel):
    transaction_id: str
    amount: float
    log_amount: float
    type: str
    category: str
    payment_method: str
    counterparty: str
    transaction_hour: int
    transaction_day: int
    risk_score: float = Field(ge=0.0, le=1.0)
    risk_level: str
    is_suspicious: bool
    risk_factors: list[RiskFactor] = Field(default_factory=list)


class RiskAnalysisResponse(BaseModel):
    status: str
    model_skeleton_version: str = "day21-25-v1"
    user_id: str | None = None
    summary: dict[str, Any]
    flagged_transactions: list[TransactionRiskItem] = Field(default_factory=list)
    evaluated_transactions: list[TransactionRiskItem] = Field(default_factory=list)


def _parse_dt(raw_dt: Any) -> datetime:
    if isinstance(raw_dt, datetime):
        return raw_dt if raw_dt.tzinfo else raw_dt.replace(tzinfo=timezone.utc)
    if isinstance(raw_dt, str) and raw_dt.strip():
        cleaned = raw_dt.strip().replace("Z", "+00:00")
        try:
            dt = datetime.fromisoformat(cleaned)
            return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
        except ValueError:
            pass
    return datetime.now(timezone.utc)


def normalize_transaction_for_ml(tx: dict[str, Any], index: int) -> dict[str, Any]:
    tx_id = str(tx.get("_id") or tx.get("id") or f"tx-{index + 1}")
    amount = max(0.0, float(tx.get("amount") or 0.0))
    tx_type = str(tx.get("type") or "Debit")
    status = str(tx.get("transactionStatus") or tx.get("status") or "Success")
    payment_method = str(tx.get("paymentMethod") or "Unknown")

    raw_cat = tx.get("category")
    if isinstance(raw_cat, dict):
        cat_label = str(raw_cat.get("subcategory") or raw_cat.get("type") or "Uncategorized")
    else:
        cat_label = str(raw_cat or "Uncategorized")

    counterparty = str(tx.get("merchant") or tx.get("receiver") or tx.get("description") or "N/A").strip()
    dt = _parse_dt(tx.get("transactionDateTime") or tx.get("date") or tx.get("createdAt"))
    hour = dt.hour
    day = dt.day
    hour_rad = (2.0 * math.pi * hour) / 24.0

    return {
        "transaction_id": tx_id,
        "amount": round(amount, 2),
        "log_amount": round(math.log1p(amount), 4),
        "type": tx_type,
        "status": status,
        "category": cat_label,
        "payment_method": payment_method,
        "counterparty": counterparty,
        "timestamp_iso": dt.isoformat(),
        "transaction_hour": hour,
        "transaction_day": day,
        "hour_sin": round(math.sin(hour_rad), 4),
        "hour_cos": round(math.cos(hour_rad), 4),
    }


def evaluate_risk_skeleton(
    transactions: list[dict[str, Any]],
    user_id: str | None = None,
    high_amount_multiplier: float = 2.0,
) -> dict[str, Any]:
    if not transactions:
        empty_resp = RiskAnalysisResponse(
            status="empty",
            user_id=user_id,
            summary={
                "total_transactions": 0,
                "suspicious_count": 0,
                "highest_risk_score": 0.0,
                "average_risk_score": 0.0,
            },
            flagged_transactions=[],
            evaluated_transactions=[],
        )
        return empty_resp.model_dump()

    normalized = [normalize_transaction_for_ml(tx, idx) for idx, tx in enumerate(transactions)]
    debit_amounts = [item["amount"] for item in normalized if item["type"].lower() == "debit" and item["amount"] > 0]
    avg_debit = (sum(debit_amounts) / len(debit_amounts)) if debit_amounts else 0.0

    evaluated: list[TransactionRiskItem] = []
    flagged: list[TransactionRiskItem] = []

    for item in normalized:
        score = 0.05
        factors: list[RiskFactor] = []

        if item["type"].lower() == "debit" and avg_debit > 0 and item["amount"] >= avg_debit * high_amount_multiplier:
            score += 0.45
            factors.append(
                RiskFactor(
                    code="AMOUNT_SPIKE",
                    label="Unusually High Debit Amount",
                    detail=f"Amount {item['amount']} is >= {high_amount_multiplier}x debit average ({round(avg_debit, 2)}).",
                )
            )

        if item["transaction_hour"] < 5 or item["transaction_hour"] >= 23:
            score += 0.25
            factors.append(
                RiskFactor(
                    code="UNUSUAL_HOUR",
                    label="Late-Night / Early-Morning Activity",
                    detail=f"Transaction occurred at hour {item['transaction_hour']:02d}:00 UTC.",
                )
            )

        if item["payment_method"] == "UPI" and item["amount"] >= 5000:
            score += 0.20
            factors.append(
                RiskFactor(
                    code="HIGH_VALUE_UPI",
                    label="High-Value UPI Transfer",
                    detail=f"UPI transaction of {item['amount']} exceeds 5000 threshold.",
                )
            )

        if item["status"] in {"Failed", "Pending"}:
            score += 0.15
            factors.append(
                RiskFactor(
                    code="NON_SUCCESS_STATUS",
                    label="Non-Completed Transaction Status",
                    detail=f"Transaction status is '{item['status']}'.",
                )
            )

        clamped_score = round(min(1.0, score), 2)
        if clamped_score >= 0.65:
            level = "high"
        elif clamped_score >= 0.35:
            level = "medium"
        else:
            level = "low"

        is_suspicious = clamped_score >= 0.50

        record = TransactionRiskItem(
            transaction_id=item["transaction_id"],
            amount=item["amount"],
            log_amount=item["log_amount"],
            type=item["type"],
            category=item["category"],
            payment_method=item["payment_method"],
            counterparty=item["counterparty"],
            transaction_hour=item["transaction_hour"],
            transaction_day=item["transaction_day"],
            risk_score=clamped_score,
            risk_level=level,
            is_suspicious=is_suspicious,
            risk_factors=factors,
        )
        evaluated.append(record)
        if is_suspicious:
            flagged.append(record)

    avg_score = round(sum(r.risk_score for r in evaluated) / len(evaluated), 2)
    max_score = round(max(r.risk_score for r in evaluated), 2)

    resp = RiskAnalysisResponse(
        status="ok",
        user_id=user_id,
        summary={
            "total_transactions": len(evaluated),
            "suspicious_count": len(flagged),
            "average_debit_amount": round(avg_debit, 2),
            "average_risk_score": avg_score,
            "highest_risk_score": max_score,
        },
        flagged_transactions=flagged,
        evaluated_transactions=evaluated,
    )
    return resp.model_dump()