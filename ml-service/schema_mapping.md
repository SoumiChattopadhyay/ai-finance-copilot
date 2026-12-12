
# PayGuard AI - Dataset and Transaction Schema Mapping

## 1. Dataset Columns vs Application Transaction Schema

| PaySim Dataset Column | Application Transaction Field | Mapping |
|---|---|---|
| amount | amount | Direct mapping |
| type | type | Partial mapping. PaySim represents operations such as TRANSFER and CASH_OUT, whereas the application uses income and expense. |
| step | transactionDateTime | Not directly mappable. Represents a relative simulation step, not an actual date or time. |
| nameOrig | userId | Not directly mappable. Represents a simulated origin account ID. |
| nameDest | merchant/receiver | Not directly mappable. Represents a simulated destination account ID. |
| oldbalanceOrg | Not available | Origin account's balance before the transaction. |
| newbalanceOrig | Not available | Origin account's balance after the transaction. |
| oldbalanceDest | Not available | Destination account's balance before the transaction. |
| newbalanceDest | Not available | Destination account's balance after the transaction. |
| isFraud | Not available | Used as the ML target label, not an application transaction field. |
| isFlaggedFraud | Not available | Existing dataset fraud flag; excluded from model inputs. |

## 2. Application Fields Not Available in PaySim

- id
- category
- paymentMethod
- transactionStatus
- description

These fields are part of the application's Transaction schema but are not provided by the selected dataset.

## 3. Important Differences

- PaySim's `type` represents transaction operations, not the application's income/expense classification.
- PaySim does not provide actual UPI payment methods or merchant categories.
- `step` is a simulation time indicator, not a real transaction timestamp.
- Account identifiers in PaySim cannot be directly treated as application user IDs.
- Post-transaction balance columns are excluded from model inputs to avoid target leakage.

## 4. Dataset Limitation

PaySim is a synthetic financial transaction dataset. Although it is useful for developing and evaluating fraud detection models, it does not contain actual UPI transaction records.
