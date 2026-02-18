import React, { useState, useEffect, useCallback } from 'react';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine, Brush
} from 'recharts';
import api from './api';

/* ─────────── helpers ─────────── */
const formatDate = (d) => d?.slice(0, 10) ?? '';
const formatPrice = (v) => v != null ? `$${Number(v).toFixed(2)}` : '-';
const CATEGORY_COLORS = {
  Geopolitical: '#e74c3c',
  OPEC: '#27ae60',
  Economic: '#3498db',
  Pandemic: '#9b59b6',
  Sanctions: '#f39c12'
};

/* ─────────── App Component ─────────── */
function App() {
  const [prices, setPrices] = useState([]);
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);
  const [changePoints, setChangePoints] = useState([]);
  const [volatility, setVolatility] = useState([]);
  const [yearlyStats, setYearlyStats] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [eventPrices, setEventPrices] = useState(null);
  const [startDate, setStartDate] = useState('1987-05-20');
  const [endDate, setEndDate] = useState('2022-11-14');
  const [resample, setResample] = useState('M');
  const [loading, setLoading] = useState(true);

  /* fetch core data */
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [p, s, e, cp, v, ys] = await Promise.all([
        api.getPrices({ start_date: startDate, end_date: endDate, resample }),
        api.getPriceStats({ start_date: startDate, end_date: endDate }),
        api.getEvents(),
        api.getChangePoints(),
        api.getVolatility(30),
        api.getYearlyStats()
      ]);
      setPrices(p);
      setStats(s);
      setEvents(e);
      setChangePoints(cp);
      setVolatility(v);
      setYearlyStats(ys);
    } catch (err) {
      console.error('Error fetching data:', err);
    }
    setLoading(false);
  }, [startDate, endDate, resample]);

  useEffect(() => { fetchData(); }, [fetchData]);

  /* event drill-down */
  const handleEventClick = async (evt) => {
    setSelectedEvent(evt);
    try {
      const data = await api.getPricesAroundEvent(evt.date, 120, 120);
      setEventPrices(data);
    } catch (err) {
      console.error(err);
    }
  };

  /* ─────────── render ─────────── */
  if (loading) {
    return (
      <div className="app">
        <div className="loading"><div className="spinner" />Loading data...</div>
      </div>
    );
  }

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <h1>Brent Oil Price Analysis Dashboard</h1>
        <p>Change Point Detection &amp; Event Impact Analysis | Birhan Energies</p>
      </header>

      {/* Stats Cards */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="label">Average Price</div>
            <div className="value">{formatPrice(stats.mean)}</div>
          </div>
          <div className="stat-card">
            <div className="label">Min Price</div>
            <div className="value">{formatPrice(stats.min)}</div>
          </div>
          <div className="stat-card">
            <div className="label">Max Price</div>
            <div className="value">{formatPrice(stats.max)}</div>
          </div>
          <div className="stat-card">
            <div className="label">Standard Deviation</div>
            <div className="value">{formatPrice(stats.std)}</div>
          </div>
          <div className="stat-card">
            <div className="label">Observations</div>
            <div className="value">{stats.count?.toLocaleString()}</div>
          </div>
          <div className="stat-card">
            <div className="label">Ann. Volatility</div>
            <div className="value">{(stats.annualized_volatility * 100).toFixed(1)}%</div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="filters">
        <div>
          <label>Start Date </label>
          <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
        </div>
        <div>
          <label>End Date </label>
          <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
        </div>
        <div>
          <label>Resample </label>
          <select value={resample} onChange={e => setResample(e.target.value)}>
            <option value="">Daily</option>
            <option value="W">Weekly</option>
            <option value="M">Monthly</option>
            <option value="Y">Yearly</option>
          </select>
        </div>
      </div>

      {/* Price Chart with Change Points */}
      <div className="chart-card">
        <h2>Brent Oil Price History with Detected Change Points</h2>
        <ResponsiveContainer width="100%" height={450}>
          <AreaChart data={prices}>
            <defs>
              <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3498db" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#3498db" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} label={{ value: 'USD/barrel', angle: -90, position: 'insideLeft' }} />
            <Tooltip formatter={(v) => [`$${Number(v).toFixed(2)}`, 'Price']} />
            <Area type="monotone" dataKey="price" stroke="#2c3e50" fill="url(#priceGrad)" strokeWidth={1.5} />
            {changePoints.map((cp, i) => (
              <ReferenceLine
                key={i}
                x={formatDate(cp['Change Point Date'])}
                stroke={Object.values(CATEGORY_COLORS)[i % 5]}
                strokeDasharray="5 5"
                strokeWidth={2}
                label={{ value: cp.Window?.split('(')[0]?.trim(), fontSize: 10, fill: '#e74c3c' }}
              />
            ))}
            <Brush dataKey="date" height={30} stroke="#3498db" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="charts-grid">
        {/* Volatility Chart */}
        <div className="chart-card">
          <h2>Rolling Volatility (30-day Annualized)</h2>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={volatility.filter((_, i) => i % 5 === 0)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Area type="monotone" dataKey="volatility" stroke="#e74c3c" fill="#e74c3c" fillOpacity={0.2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Yearly Stats */}
        <div className="chart-card">
          <h2>Yearly Average Price</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={yearlyStats}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
              <XAxis dataKey="Year" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => [`$${Number(v).toFixed(2)}`]} />
              <Bar dataKey="mean_price" fill="#3498db" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Change Points Table */}
      <div className="chart-card">
        <h2>Detected Change Points</h2>
        <div style={{ overflowX: 'auto' }}>
          <table className="cp-table">
            <thead>
              <tr>
                <th>Analysis Window</th>
                <th>Change Point Date</th>
                <th>Mean Before</th>
                <th>Mean After</th>
                <th>Price Shift</th>
                <th>Shift %</th>
              </tr>
            </thead>
            <tbody>
              {changePoints.map((cp, i) => {
                const shift = cp['Price Shift ($)'] || cp['shift'];
                const shiftPct = cp['Shift (%)'] || cp['shift_pct'];
                const isPositive = shift > 0;
                return (
                  <tr key={i}>
                    <td>{cp.Window || cp.window}</td>
                    <td>{formatDate(String(cp['Change Point Date'] || cp.date))}</td>
                    <td>{formatPrice(cp['Mean Before ($)'] || cp.mu_before)}</td>
                    <td>{formatPrice(cp['Mean After ($)'] || cp.mu_after)}</td>
                    <td className={isPositive ? 'shift-positive' : 'shift-negative'}>
                      {isPositive ? '+' : ''}{formatPrice(shift)}
                    </td>
                    <td className={isPositive ? 'shift-positive' : 'shift-negative'}>
                      {isPositive ? '+' : ''}{shiftPct?.toFixed(1)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Events & Drill-down */}
      <div className="charts-grid">
        <div className="chart-card">
          <h2>Key Events Timeline</h2>
          <p style={{ fontSize: 13, color: '#7f8c8d', marginBottom: 12 }}>
            Click an event to see price impact
          </p>
          <div className="events-list" style={{ maxHeight: 500, overflowY: 'auto' }}>
            {events.map((evt, i) => (
              <div
                key={i}
                className={`event-item ${evt.category} ${selectedEvent?.date === evt.date ? 'selected' : ''}`}
                onClick={() => handleEventClick(evt)}
              >
                <div className="event-date">{formatDate(evt.date)}</div>
                <div className="event-details">
                  <div className="event-name">{evt.event}</div>
                  <div className="event-desc">{evt.description}</div>
                  <span className={`event-category ${evt.category}`}>{evt.category}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Event Drill-down */}
        <div className="chart-card">
          <h2>Event Impact Analysis</h2>
          {selectedEvent && eventPrices ? (
            <>
              <h3>{selectedEvent.event} ({formatDate(selectedEvent.date)})</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={eventPrices.prices}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
                  <Tooltip formatter={(v) => [`$${Number(v).toFixed(2)}`, 'Price']} />
                  <ReferenceLine x={selectedEvent.date} stroke="#e74c3c" strokeDasharray="5 5" strokeWidth={2} label="Event" />
                  {eventPrices.stats?.mean_before && (
                    <ReferenceLine y={eventPrices.stats.mean_before} stroke="#27ae60" strokeDasharray="3 3"
                      label={{ value: `Before: $${eventPrices.stats.mean_before}`, fontSize: 11 }} />
                  )}
                  {eventPrices.stats?.mean_after && (
                    <ReferenceLine y={eventPrices.stats.mean_after} stroke="#e74c3c" strokeDasharray="3 3"
                      label={{ value: `After: $${eventPrices.stats.mean_after}`, fontSize: 11 }} />
                  )}
                  <Line type="monotone" dataKey="price" stroke="#2c3e50" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
              {eventPrices.stats && (
                <div className="stats-grid" style={{ marginTop: 16 }}>
                  <div className="stat-card">
                    <div className="label">Mean Before</div>
                    <div className="value">{formatPrice(eventPrices.stats.mean_before)}</div>
                  </div>
                  <div className="stat-card">
                    <div className="label">Mean After</div>
                    <div className="value">{formatPrice(eventPrices.stats.mean_after)}</div>
                  </div>
                  <div className="stat-card">
                    <div className="label">Vol. Before</div>
                    <div className="value">{formatPrice(eventPrices.stats.volatility_before)}</div>
                  </div>
                  <div className="stat-card">
                    <div className="label">Vol. After</div>
                    <div className="value">{formatPrice(eventPrices.stats.volatility_after)}</div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <p style={{ color: '#7f8c8d', padding: 40, textAlign: 'center' }}>
              Select an event from the timeline to see its price impact
            </p>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer style={{ textAlign: 'center', padding: 20, color: '#7f8c8d', fontSize: 13 }}>
        Birhan Energies — Brent Oil Change Point Analysis Dashboard © 2026
      </footer>
    </div>
  );
}

export default App;
