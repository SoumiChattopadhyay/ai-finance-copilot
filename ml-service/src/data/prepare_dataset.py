from pathlib import Path

import numpy as np
import pandas as pd

from sklearn.model_selection import train_test_split


# 1. PATH CONFIGURATION
BASE_DIR = Path(__file__).resolve().parents[2]

RAW_FILE = (
    BASE_DIR
    / "data"
    / "raw"
    / "PS_20174392719_1491204439457_log.csv"
)

PROCESSED_DIR = BASE_DIR / "data" / "processed"

PROCESSED_DIR.mkdir(parents=True, exist_ok=True)


# 2. DATASET CONFIGURATION
TARGET = "isFraud"

REQUIRED_COLUMNS = [
    "step",
    "type",
    "amount",
    "oldbalanceOrg",
    "oldbalanceDest",
    "isFraud"
]

TRANSACTION_TYPES = [
    "PAYMENT",
    "TRANSFER",
    "CASH_OUT",
    "CASH_IN",
    "DEBIT"
]


# 3. LOAD DATASET
def load_dataset():

    print("Loading dataset...")

    df = pd.read_csv(
        RAW_FILE,
        usecols=REQUIRED_COLUMNS,
        dtype={
            "step": "int16",
            "type": "category",
            "amount": "float32",
            "oldbalanceOrg": "float32",
            "oldbalanceDest": "float32",
            "isFraud": "int8"
        }
    )

    print("Dataset loaded successfully.")
    print("Original shape:", df.shape)

    return df


# 4. DATA CLEANING
def clean_dataset(df):

    print("\nCleaning dataset...")

    # Remove rows with missing required values
    df = df.dropna(subset=REQUIRED_COLUMNS).copy()

    # Remove invalid numeric values
    numeric_columns = [
        "step",
        "amount",
        "oldbalanceOrg",
        "oldbalanceDest"
    ]

    for column in numeric_columns:

        df = df[
            np.isfinite(df[column])
        ]

    # Validate transaction amount
    df = df[df["amount"] >= 0]

    # Validate balances
    df = df[
        (df["oldbalanceOrg"] >= 0)
        & (df["oldbalanceDest"] >= 0)
    ]

    # Validate target labels
    df = df[df[TARGET].isin([0, 1])]

    # Validate transaction types
    df = df[
        df["type"].isin(TRANSACTION_TYPES)
    ]

    df = df.reset_index(drop=True)

    print("Cleaning completed.")
    print("Cleaned shape:", df.shape)

    return df


# 5. FEATURE ENGINEERING
def engineer_features(df):

    print("\nGenerating features...")

    df = df.copy()

    # Transaction amount transformation
    df["log_amount"] = np.log1p(df["amount"])

    # Transaction hour derived from PaySim step
    df["transaction_hour"] = df["step"] % 24

    # Approximate day index
    df["transaction_day"] = df["step"] // 24

    # Cyclical time representation
    df["hour_sin"] = np.sin(
        2 * np.pi * df["transaction_hour"] / 24
    )

    df["hour_cos"] = np.cos(
        2 * np.pi * df["transaction_hour"] / 24
    )

    # Origin balance features
    df["origin_balance_after_amount"] = (
        df["oldbalanceOrg"] - df["amount"]
    )

    df["origin_amount_ratio"] = (
        df["amount"] / (df["oldbalanceOrg"] + 1)
    )

    # Destination balance ratio
    df["destination_amount_ratio"] = (
        df["amount"] / (df["oldbalanceDest"] + 1)
    )

    # Transaction operation indicators
    df["is_transfer"] = (
        df["type"] == "TRANSFER"
    ).astype("int8")

    df["is_cash_out"] = (
        df["type"] == "CASH_OUT"
    ).astype("int8")

    # One-hot encode transaction type
    df["type"] = pd.Categorical(
        df["type"],
        categories=TRANSACTION_TYPES
    )

    df = pd.get_dummies(
        df,
        columns=["type"],
        prefix="type",
        dtype="int8"
    )

    print("Feature engineering completed.")

    return df


# 6. FINAL FEATURE SELECTION
FEATURE_COLUMNS = [
    "step",
    "amount",
    "oldbalanceOrg",
    "oldbalanceDest",
    "log_amount",
    "transaction_hour",
    "transaction_day",
    "hour_sin",
    "hour_cos",
    "origin_balance_after_amount",
    "origin_amount_ratio",
    "destination_amount_ratio",
    "is_transfer",
    "is_cash_out",
    "type_PAYMENT",
    "type_TRANSFER",
    "type_CASH_OUT",
    "type_CASH_IN",
    "type_DEBIT"
]


# 7. TRAIN / TEST SPLIT
def split_dataset(df):

    print("\nPreparing train/test datasets...")

    X = df[FEATURE_COLUMNS]
    y = df[TARGET]

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.20,
        random_state=42,
        stratify=y
    )

    train_df = X_train.copy()
    train_df[TARGET] = y_train

    test_df = X_test.copy()
    test_df[TARGET] = y_test

    return train_df, test_df


# 8. SAVE OUTPUT FILES
def save_outputs(df, train_df, test_df):

    clean_path = PROCESSED_DIR / "clean_dataset.csv"
    train_path = PROCESSED_DIR / "train.csv"
    test_path = PROCESSED_DIR / "test.csv"

    df.to_csv(clean_path, index=False)
    train_df.to_csv(train_path, index=False)
    test_df.to_csv(test_path, index=False)

    print("\nFiles saved successfully.")

    print("Clean dataset:", clean_path)
    print("Training dataset:", train_path)
    print("Testing dataset:", test_path)


# 9. DATASET SUMMARY
def display_summary(df, train_df, test_df):

    print("\n========== DATASET SUMMARY ==========")

    print("Total records:", len(df))

    print("\nFraud distribution:")
    print(df[TARGET].value_counts())

    print("\nFraud percentage:")
    print(df[TARGET].value_counts(normalize=True) * 100)

    print("\nNumber of features:", len(FEATURE_COLUMNS))

    print("\nTraining records:", len(train_df))
    print("Testing records:", len(test_df))

    print("\nTraining fraud distribution:")
    print(train_df[TARGET].value_counts())

    print("\nTesting fraud distribution:")
    print(test_df[TARGET].value_counts())

    print("\n=====================================")


# 10. MAIN EXECUTION
def main():

    df = load_dataset()

    df = clean_dataset(df)

    df = engineer_features(df)

    # Keep only selected ML features and target
    final_columns = FEATURE_COLUMNS + [TARGET]

    df = df[final_columns]

    train_df, test_df = split_dataset(df)

    save_outputs(df, train_df, test_df)

    display_summary(df, train_df, test_df)


if __name__ == "__main__":
    main()
