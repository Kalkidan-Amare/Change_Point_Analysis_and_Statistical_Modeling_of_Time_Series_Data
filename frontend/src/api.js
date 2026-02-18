import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = {
  getPrices: (params = {}) => 
    axios.get(`${API_BASE}/prices`, { params }).then(res => res.data),

  getPriceStats: (params = {}) =>
    axios.get(`${API_BASE}/prices/stats`, { params }).then(res => res.data),
  
  getReturns: (params = {}) =>
    axios.get(`${API_BASE}/prices/returns`, { params }).then(res => res.data),

  getVolatility: (window = 30) =>
    axios.get(`${API_BASE}/prices/volatility`, { params: { window } }).then(res => res.data),

  getEvents: (category = null) =>
    axios.get(`${API_BASE}/events`, { params: category ? { category } : {} }).then(res => res.data),

  getEventCategories: () =>
    axios.get(`${API_BASE}/events/categories`).then(res => res.data),

  getChangePoints: () =>
    axios.get(`${API_BASE}/changepoints`).then(res => res.data),

  getPricesAroundEvent: (date, daysBefore = 90, daysAfter = 90) =>
    axios.get(`${API_BASE}/prices/around-event`, {
      params: { date, days_before: daysBefore, days_after: daysAfter }
    }).then(res => res.data),

  getYearlyStats: () =>
    axios.get(`${API_BASE}/prices/yearly-stats`).then(res => res.data),
};

export default api;
