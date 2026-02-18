# Analysis Plan: Change Point Analysis of Brent Oil Prices

## 1. Planned Analysis Steps

### Step 1: Data Loading & Preparation
- Load Brent oil price data (May 1987 - November 2022)
- Parse mixed-format dates, sort chronologically, handle missing values
- Compute log returns: log(price_t) - log(price_{t-1})

### Step 2: Exploratory Data Analysis
- Visualize raw price time series to identify visual structural breaks
- Analyze rolling means and volatility patterns across different windows
- Generate summary statistics by decade and year
- Identify the top extreme price movements

### Step 3: Time Series Properties
- **Stationarity Testing**: ADF and KPSS tests on raw prices and log returns
- **Trend Analysis**: Rolling means (30, 90, 365-day) to identify long-term trends
- **Volatility Patterns**: Annualized rolling volatility to detect volatility clustering
- **Autocorrelation**: ACF/PACF analysis for both prices and returns

### Step 4: Event Research & Compilation
- Research and compile 15+ key geopolitical/economic events affecting oil markets
- Categorize events: Geopolitical, OPEC decisions, Economic crises, Sanctions, Pandemic
- Overlay events on price charts for visual correlation analysis

### Step 5: Bayesian Change Point Detection (PyMC)
- Build a Bayesian model with discrete uniform prior for change point (tau)
- Define before/after mean parameters with appropriate priors
- Use pm.math.switch for regime selection
- Run MCMC sampling via pm.sample()
- Extend to multiple change points for comprehensive analysis

### Step 6: Model Diagnostics & Interpretation
- Check convergence: r_hat values, trace plots, effective sample sizes
- Analyze posterior distributions for change point locations
- Quantify price regime shifts (before vs. after parameters)
- Associate detected change points with researched events

### Step 7: Dashboard Development
- Flask backend with REST APIs for price data, change points, events
- React frontend with interactive charts, filtering, and event highlighting
- Responsive design for multiple devices

### Step 8: Reporting & Communication
- Comprehensive analysis report with visualizations
- Quantified impact statements for each major change point
- Limitations discussion and future work recommendations

## 2. Assumptions and Limitations

### Assumptions
1. **Data Quality**: The Brent oil price dataset is accurate and represents closing prices
2. **Trading Days Only**: The dataset contains only trading days; weekends and holidays are excluded
3. **Price Efficiency**: Prices reflect available market information at the time of recording
4. **Single Commodity**: Analysis focuses solely on Brent crude; other benchmarks (WTI) may differ
5. **Event Timing**: Events are assigned single dates, though their effects may unfold over days/weeks

### Limitations
1. **Correlation vs. Causation**: Identifying a change point near a known event does NOT prove the event caused the price change. Multiple concurrent factors always influence oil markets. Our analysis identifies statistical correlations in time, not causal mechanisms.
2. **Single Change Point Simplification**: A basic model with one change point oversimplifies historical complexity. Real oil markets have experienced many structural breaks.
3. **External Factors**: Many factors affect oil prices simultaneously (supply, demand, speculation, currency fluctuations, weather, technology changes). Isolating one factor is inherently limited.
4. **Retrospective Bias**: Knowing events in hindsight may bias our interpretation of which events "caused" detected changes.
5. **Model Assumptions**: The Normal distribution assumption for prices/returns may not capture fat tails and skewness observed in oil markets.
6. **Data Frequency**: Daily data may miss intraday dynamics; weekly/monthly aggregation smooths important signals.

### Correlation ≠ Causation
A critical distinction must be maintained between:
- **Statistical correlation in time**: A change point detected near an event date
- **Causal impact**: The event actually causing the price change

To strengthen causal claims, one would need:
- Controlled experiments (impossible in commodity markets)
- Instrumental variable approaches
- Comparison with synthetic control groups
- Domain expert validation of mechanisms

## 3. Communication Channels
- **Technical Report**: Jupyter notebooks with detailed analysis for data science team
- **Executive Summary**: 1-2 page PDF for C-suite and policymakers
- **Interactive Dashboard**: Web application for stakeholders to explore data
- **Blog Post**: Medium-format article for broader audience
- **Presentation**: Slide deck for investor briefings
