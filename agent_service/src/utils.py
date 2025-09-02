"""
Module for dataset summarization utilities.

This module provides functions to quickly inspect and summarize tabular datasets.
It is designed to give a human-readable overview of a DataFrame's shape and features,
making it useful for exploratory data analysis (EDA), reporting, or automated documentation.
"""

import pandas as pd


def dataset_summarization(df: pd.DataFrame) -> str:
    """
    Generate a concise summary of a pandas DataFrame.

    The summary includes:
      - Total number of rows (observations).
      - Total number of columns (features).
      - A list of all feature names with their corresponding data types.

    Args:
    df: Input DataFrame to be summarized.

    Returns:
    str: A formatted string describing the dataset's dimensions and features.
    """

    rows, columns = df.shape
    feature_lines = "\n".join(
        f"- **{col}**: `{dtype}`" for col, dtype in df.dtypes.items()
    )

    return (
        f"The dataset has **{rows} rows** and **{columns} columns**.\n\n"
        f"It contains the following features:\n\n{feature_lines}"
    )
