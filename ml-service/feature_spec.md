
# PayGuard AI - ML Feature Specification

## Dataset
PS_20174392719_1491204439457_log.csv

## Target Variable
- isFraud
- 0 = Legitimate transaction
- 1 = Fraudulent transaction

## 1. Transaction Features
- step
- amount
- log_amount

## 2. Balance Features
- oldbalanceOrg
- oldbalanceDest
- origin_balance_after_amount
- origin_amount_ratio
- destination_amount_ratio

## 3. Time Features
- transaction_hour
- transaction_day
- hour_sin
- hour_cos

## 4. Behavioural Indicators
- is_transfer
- is_cash_out

## 5. Encoded Transaction Types
- type_PAYMENT
- type_TRANSFER
- type_CASH_OUT
- type_CASH_IN
- type_DEBIT

## Excluded Columns
- nameOrig: Raw origin account identifier
- nameDest: Raw destination account identifier
- newbalanceOrig: Post-transaction balance
- newbalanceDest: Post-transaction balance
- isFlaggedFraud: Existing fraud flag
- isFraud: Target variable, not an input feature

## Dataset Split
- Training: 80%
- Testing: 20%
- Random state: 42
- Stratified split: Yes

## Evaluation Metrics
- Precision
- Recall
- F1-score
- PR-AUC
- Confusion Matrix
