# Bayesian Change Point Detection - Model Documentation

## Model Specification

### Single Change Point Model

For a time series of prices $y_1, y_2, \ldots, y_N$, we assume a structural break occurs
at an unknown time index $\tau$:

$$
y_t \sim \begin{cases} 
\mathcal{N}(\mu_1, \sigma^2) & \text{if } t \leq \tau \\
\mathcal{N}(\mu_2, \sigma^2) & \text{if } t > \tau
\end{cases}
$$

### Priors

| Parameter | Prior | Description |
|-----------|-------|-------------|
| $\tau$ | DiscreteUniform(0, N-1) | Change point location |
| $\mu_1$ | Normal(mean_price, 30) | Mean before change |
| $\mu_2$ | Normal(mean_price, 30) | Mean after change |
| $\sigma$ | HalfNormal(20) | Observation noise |

### MCMC Configuration
- Sampler: NUTS (No-U-Turn Sampler) for continuous parameters
- Metropolis for discrete $\tau$
- Chains: 2
- Tune: 1000, Samples: 2000

## Convergence Criteria
- $\hat{R}$ < 1.05 for all parameters
- Effective sample size > 200
- Visual trace plot inspection
