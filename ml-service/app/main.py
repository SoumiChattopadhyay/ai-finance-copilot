from typing import Any
from fastapi import FastAPI
from pydantic import BaseModel, Field

from app.spending_analysis import analyze_spending

app = FastAPI(title="AI Finance Copilot - ML Spending Analysis Service")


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
