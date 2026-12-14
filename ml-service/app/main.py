from typing import Any
from fastapi import FastAPI
from pydantic import BaseModel, Field

from app.risk_service import (
    RiskAnalysisRequest,
    RiskAnalysisResponse,
    evaluate_risk_skeleton,
)
from app.spending_analysis import analyze_spending

app = FastAPI(title="AI Finance Copilot - ML & Risk Service")


class SpendingAnalysisRequest(BaseModel):
    transactions: list[dict[str, Any]] = Field(default_factory=list)
    spike_multiplier: float = Field(default=1.5, gt=0.5, le=10.0)


@app.get("/")
def home():
    return {"message": "ML Service is running."}


@app.post("/api/spending-analysis")
def spending_analysis(payload: SpendingAnalysisRequest):
    return analyze_spending(
        transactions=payload.transactions,
        spike_multiplier=payload.spike_multiplier,
    )


@app.get("/api/risk-analysis/schema")
def risk_analysis_schema():
    return {
        "request_schema": RiskAnalysisRequest.model_json_schema(),
        "response_schema": RiskAnalysisResponse.model_json_schema(),
    }


@app.post("/api/risk-analysis")
def risk_analysis(payload: RiskAnalysisRequest):
    return evaluate_risk_skeleton(
        transactions=payload.transactions,
        user_id=payload.user_id,
        high_amount_multiplier=payload.high_amount_multiplier,
    )