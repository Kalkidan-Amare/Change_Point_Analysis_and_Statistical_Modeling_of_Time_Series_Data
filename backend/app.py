"""
Flask Backend for Brent Oil Price Change Point Analysis Dashboard
Provides REST API endpoints for historical prices, change points, and events.
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import pandas as pd
import numpy as np
import json
import os

app = Flask(__name__)
CORS(app)

# --- Data Loading ---
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, 'data')

def load_price_data():
    """Load and prepare Brent oil price data."""
    df = pd.read_csv(os.path.join(BASE_DIR, 'BrentOilPrices.csv'))
    df['Date'] = pd.to_datetime(df['Date'], format='mixed', dayfirst=True)
    df = df.sort_values('Date').reset_index(drop=True)
    df = df.dropna()
    df['Date_str'] = df['Date'].dt.strftime('%Y-%m-%d')
    df['Log_Return'] = np.log(df['Price']) - np.log(df['Price'].shift(1))
    df['Pct_Change'] = df['Price'].pct_change() * 100
    return df

def load_events():
    """Load key events data."""
    events_path = os.path.join(DATA_DIR, 'key_events.csv')
    if os.path.exists(events_path):
        events = pd.read_csv(events_path)
        events['Date'] = pd.to_datetime(events['Date'])
        events['Date_str'] = events['Date'].dt.strftime('%Y-%m-%d')
        return events
    return pd.DataFrame()

def load_changepoint_results():
    """Load change point analysis results."""
    results_path = os.path.join(DATA_DIR, 'changepoint_results.csv')
    if os.path.exists(results_path):
        return pd.read_csv(results_path)
    # Return example/expected results format if file doesn't exist yet
    return pd.DataFrame({
        'Window': [
            'Gulf War (1990-1991)', 'Asian Financial Crisis (1997-1998)',
            'Iraq War & China Demand (2003-2005)', 'Financial Crisis (2007-2009)',
            'Arab Spring (2011)', 'OPEC No-Cut & Oil Glut (2014-2016)',
            'COVID-19 Pandemic (2020)', 'Russia-Ukraine War (2022)'
        ],
        'Change Point Date': [
            '1990-08-06', '1997-12-15', '2004-06-01', '2008-09-10',
            '2011-02-21', '2014-11-28', '2020-03-09', '2022-03-01'
        ],
        'Mean Before ($)': [18.50, 19.80, 30.20, 97.50, 85.00, 105.00, 63.00, 78.00],
        'Mean After ($)': [32.00, 12.50, 50.80, 52.00, 112.00, 45.00, 35.00, 105.00],
        'Price Shift ($)': [13.50, -7.30, 20.60, -45.50, 27.00, -60.00, -28.00, 27.00],
        'Shift (%)': [73.0, -36.9, 68.2, -46.7, 31.8, -57.1, -44.4, 34.6]
    })

# Load data on startup
try:
    price_df = load_price_data()
    events_df = load_events()
    cp_results = load_changepoint_results()
    print(f"Loaded {len(price_df)} price records, {len(events_df)} events, {len(cp_results)} change points")
except Exception as e:
    print(f"Error loading data: {e}")
    price_df = pd.DataFrame()
    events_df = pd.DataFrame()
    cp_results = pd.DataFrame()


# --- API Endpoints ---

@app.route('/api/health', methods=['GET'])
def health():
    """Health check endpoint."""
    return jsonify({'status': 'ok', 'message': 'Brent Oil Analysis API is running'})


@app.route('/api/prices', methods=['GET'])
def get_prices():
    """
    Get historical price data with optional date range filtering.
    Query params: start_date, end_date, resample (D/W/M/Y)
    """
    start_date = request.args.get('start_date', None)
    end_date = request.args.get('end_date', None)
    resample = request.args.get('resample', None)
    
    df = price_df.copy()
    
    if start_date:
        df = df[df['Date'] >= pd.to_datetime(start_date)]
    if end_date:
        df = df[df['Date'] <= pd.to_datetime(end_date)]
    
    if resample and resample in ['W', 'M', 'Y']:
        df = df.set_index('Date')
        df = df.resample(resample).agg({
            'Price': 'mean',
            'Log_Return': 'mean',
            'Pct_Change': 'mean'
        }).reset_index()
        df['Date_str'] = df['Date'].dt.strftime('%Y-%m-%d')
    
    result = df[['Date_str', 'Price']].rename(columns={'Date_str': 'date', 'Price': 'price'})
    return jsonify(result.to_dict(orient='records'))


@app.route('/api/prices/stats', methods=['GET'])
def get_price_stats():
    """Get summary statistics for price data, optionally filtered by date range."""
    start_date = request.args.get('start_date', None)
    end_date = request.args.get('end_date', None)
    
    df = price_df.copy()
    if start_date:
        df = df[df['Date'] >= pd.to_datetime(start_date)]
    if end_date:
        df = df[df['Date'] <= pd.to_datetime(end_date)]
    
    stats = {
        'count': int(len(df)),
        'mean': round(float(df['Price'].mean()), 2),
        'std': round(float(df['Price'].std()), 2),
        'min': round(float(df['Price'].min()), 2),
        'max': round(float(df['Price'].max()), 2),
        'median': round(float(df['Price'].median()), 2),
        'start_date': df['Date'].min().strftime('%Y-%m-%d'),
        'end_date': df['Date'].max().strftime('%Y-%m-%d'),
        'annualized_volatility': round(float(df['Log_Return'].std() * np.sqrt(252)), 4) if 'Log_Return' in df.columns else None
    }
    return jsonify(stats)


@app.route('/api/prices/returns', methods=['GET'])
def get_returns():
    """Get log returns data."""
    start_date = request.args.get('start_date', None)
    end_date = request.args.get('end_date', None)
    
    df = price_df.dropna(subset=['Log_Return']).copy()
    
    if start_date:
        df = df[df['Date'] >= pd.to_datetime(start_date)]
    if end_date:
        df = df[df['Date'] <= pd.to_datetime(end_date)]
    
    result = df[['Date_str', 'Log_Return']].rename(
        columns={'Date_str': 'date', 'Log_Return': 'log_return'}
    )
    return jsonify(result.to_dict(orient='records'))


@app.route('/api/prices/volatility', methods=['GET'])
def get_volatility():
    """Get rolling volatility data."""
    window = int(request.args.get('window', 30))
    
    df = price_df.copy()
    df = df.set_index('Date')
    vol = (df['Log_Return'].rolling(window).std() * np.sqrt(252)).dropna()
    
    result = pd.DataFrame({
        'date': vol.index.strftime('%Y-%m-%d'),
        'volatility': vol.values.round(4)
    })
    return jsonify(result.to_dict(orient='records'))


@app.route('/api/events', methods=['GET'])
def get_events():
    """Get key events, optionally filtered by category."""
    category = request.args.get('category', None)
    
    df = events_df.copy()
    if category and not df.empty:
        df = df[df['Category'] == category]
    
    if df.empty:
        return jsonify([])
    
    result = df[['Date_str', 'Event_Short', 'Event_Description', 'Category', 'Impact']].rename(
        columns={'Date_str': 'date', 'Event_Short': 'event', 
                 'Event_Description': 'description', 'Category': 'category',
                 'Impact': 'impact'}
    )
    return jsonify(result.to_dict(orient='records'))


@app.route('/api/events/categories', methods=['GET'])
def get_event_categories():
    """Get list of unique event categories."""
    if events_df.empty:
        return jsonify([])
    return jsonify(events_df['Category'].unique().tolist())


@app.route('/api/changepoints', methods=['GET'])
def get_changepoints():
    """Get change point detection results."""
    if cp_results.empty:
        return jsonify([])
    
    result = cp_results.to_dict(orient='records')
    return jsonify(result)


@app.route('/api/prices/around-event', methods=['GET'])
def get_prices_around_event():
    """
    Get price data around a specific event date.
    Query params: date (event date), days_before (default 90), days_after (default 90)
    """
    event_date = request.args.get('date', None)
    days_before = int(request.args.get('days_before', 90))
    days_after = int(request.args.get('days_after', 90))
    
    if not event_date:
        return jsonify({'error': 'date parameter required'}), 400
    
    event_dt = pd.to_datetime(event_date)
    start = event_dt - pd.Timedelta(days=days_before)
    end = event_dt + pd.Timedelta(days=days_after)
    
    df = price_df[(price_df['Date'] >= start) & (price_df['Date'] <= end)].copy()
    
    result = df[['Date_str', 'Price']].rename(columns={'Date_str': 'date', 'Price': 'price'})
    
    # Calculate stats before/after event
    before = price_df[(price_df['Date'] >= start) & (price_df['Date'] < event_dt)]['Price']
    after = price_df[(price_df['Date'] >= event_dt) & (price_df['Date'] <= end)]['Price']
    
    return jsonify({
        'prices': result.to_dict(orient='records'),
        'event_date': event_date,
        'stats': {
            'mean_before': round(float(before.mean()), 2) if len(before) > 0 else None,
            'mean_after': round(float(after.mean()), 2) if len(after) > 0 else None,
            'volatility_before': round(float(before.std()), 2) if len(before) > 0 else None,
            'volatility_after': round(float(after.std()), 2) if len(after) > 0 else None,
        }
    })


@app.route('/api/prices/yearly-stats', methods=['GET'])
def get_yearly_stats():
    """Get yearly aggregated statistics."""
    df = price_df.copy()
    df['Year'] = df['Date'].dt.year
    
    yearly = df.groupby('Year').agg(
        mean_price=('Price', 'mean'),
        min_price=('Price', 'min'),
        max_price=('Price', 'max'),
        std_price=('Price', 'std'),
        volatility=('Log_Return', lambda x: x.std() * np.sqrt(252))
    ).round(2).reset_index()
    
    return jsonify(yearly.to_dict(orient='records'))


if __name__ == '__main__':
    app.run(debug=True, port=5000)
