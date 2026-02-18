"""
Utility functions for change point analysis.
Reusable helpers for data processing and model building.
"""

import pandas as pd
import numpy as np


def load_and_prepare_data(filepath):
    """Load Brent oil price data and compute derived features."""
    df = pd.read_csv(filepath)
    df['Date'] = pd.to_datetime(df['Date'], format='mixed', dayfirst=True)
    df = df.sort_values('Date').reset_index(drop=True)
    df.set_index('Date', inplace=True)
    df = df.dropna()
    df['Log_Return'] = np.log(df['Price']) - np.log(df['Price'].shift(1))
    df['Pct_Change'] = df['Price'].pct_change() * 100
    df = df.dropna()
    return df


def compute_rolling_stats(df, window=30):
    """Compute rolling mean, std, and annualized volatility."""
    stats = pd.DataFrame(index=df.index)
    stats['Rolling_Mean'] = df['Price'].rolling(window).mean()
    stats['Rolling_Std'] = df['Price'].rolling(window).std()
    stats['Annualized_Vol'] = df['Log_Return'].rolling(window).std() * np.sqrt(252)
    return stats.dropna()


def get_price_window(df, start_date, end_date):
    """Extract a time window from the dataset."""
    return df.loc[start_date:end_date].copy()


def compute_impact_stats(df, event_date, days_before=90, days_after=90):
    """Compute before/after statistics around an event date."""
    event_dt = pd.to_datetime(event_date)
    before = df[(df.index >= event_dt - pd.Timedelta(days=days_before)) & (df.index < event_dt)]
    after = df[(df.index >= event_dt) & (df.index <= event_dt + pd.Timedelta(days=days_after))]
    
    return {
        'mean_before': before['Price'].mean(),
        'mean_after': after['Price'].mean(),
        'std_before': before['Price'].std(),
        'std_after': after['Price'].std(),
        'shift': after['Price'].mean() - before['Price'].mean(),
        'shift_pct': ((after['Price'].mean() - before['Price'].mean()) / before['Price'].mean()) * 100
    }
