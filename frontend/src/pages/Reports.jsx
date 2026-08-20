import { useEffect, useState } from 'react';
import { getDailySales, getStockAlerts, getPopularItems } from '../api/reportsApi';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, PieChart, Pie, Legend
} from 'recharts';

const COLORS = ['#f97316','#8b5cf6','#22c55e','#3b82f6','#eab308','#ef4444','#06b6d4','#ec4899'];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:8, padding:'10px 14px' }}>
        <p style={{ fontSize:12, color:'var(--text-muted)' }}>{label}</p>
        {payload.map((p,i) => (
          <p key={i} style={{ fontSize:14, fontWeight:700, color:p.color }}>
            {p.name}: {p.name==='revenue' ? `$${Number(p.value).toFixed(2)}` : p.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function Reports() {
  const [salesData, setSalesData] = useState(null);
  const [stockAlerts, setStockAlerts] = useState(null);
  const [popularItems, setPopularItems] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0,10);
  });
  const [toDate, setToDate] = useState(new Date().toISOString().slice(0,10));
  const [error, setError] = useState('');

  const fetchReports = async () => {
    setLoading(true);
    setError('');
    try {
      const [s, a, p] = await Promise.all([
        getDailySales({ from_date: fromDate, to_date: toDate }),
        getStockAlerts(),
        getPopularItems({ from_date: fromDate, to_date: toDate, limit: 10 }),
      ]);
      setSalesData(s.data);
      setStockAlerts(a.data);
      setPopularItems(p.data);
    } catch (err) {
      setError(err.response?.status === 403
        ? 'Some reports require admin access. Log in as an admin to view full reports.'
        : 'Failed to load reports.');
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchReports(); }, []);

  const chartData = salesData?.daily_breakdown?.map(d => ({
    date: d.day?.slice(5),
    revenue: parseFloat(d.total_revenue || 0),
    orders: d.order_count,
  })) || [];

  const popData = popularItems?.items?.map(i => ({
    name: i.menu_item__name,
    qty: i.total_quantity,
    revenue: parseFloat(i.total_revenue || 0),
  })) || [];

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>📈 Reports & Analytics</h2>
          <p>Business intelligence and performance metrics</p>
        </div>
      </div>

      {/* Date Range */}
      <div className="card" style={{ marginBottom:24 }}>
        <div style={{ display:'flex', gap:16, alignItems:'flex-end', flexWrap:'wrap' }}>
          <div className="form-group">
            <label className="form-label">From Date</label>
            <input id="report-from" type="date" className="form-input" value={fromDate}
              onChange={e => setFromDate(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">To Date</label>
            <input id="report-to" type="date" className="form-input" value={toDate}
              onChange={e => setToDate(e.target.value)} />
          </div>
          <button id="report-apply" className="btn btn-primary" onClick={fetchReports} disabled={loading}>
            {loading ? '⏳ Loading…' : '🔄 Apply'}
          </button>
        </div>
      </div>

      {error && <div className="alert alert-warning" style={{ marginBottom:20 }}>⚠️ {error}</div>}

      {loading ? (
        <LoadingSpinner text="Loading reports…" />
      ) : (
        <>
          {/* Summary Cards */}
          {salesData && (
            <div className="stats-grid" style={{ marginBottom:24 }}>
              <div className="stat-card">
                <div className="stat-icon blue">💰</div>
                <div>
                  <div className="stat-value">${Number(salesData.summary?.total_revenue || 0).toFixed(2)}</div>
                  <div className="stat-label">Total Revenue</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon orange">🧾</div>
                <div>
                  <div className="stat-value">{salesData.summary?.total_orders || 0}</div>
                  <div className="stat-label">Total Orders (Paid)</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon green">📊</div>
                <div>
                  <div className="stat-value">
                    {salesData.summary?.total_orders
                      ? `$${(salesData.summary.total_revenue / salesData.summary.total_orders).toFixed(2)}`
                      : '$0.00'}
                  </div>
                  <div className="stat-label">Avg Order Value</div>
                </div>
              </div>
              {stockAlerts && (
                <div className="stat-card">
                  <div className={`stat-icon ${stockAlerts.count > 0 ? 'red' : 'green'}`}>
                    {stockAlerts.count > 0 ? '⚠️' : '✅'}
                  </div>
                  <div>
                    <div className="stat-value">{stockAlerts.count}</div>
                    <div className="stat-label">Low Stock Items</div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Sales Chart */}
          {chartData.length > 0 && (
            <div className="chart-card" style={{ marginBottom:24 }}>
              <div className="chart-header">
                <div>
                  <div className="chart-title">📈 Daily Revenue Trend</div>
                  <div className="chart-subtitle">{fromDate} → {toDate}</div>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="revGrad2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" tick={{ fill:'var(--text-muted)', fontSize:11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill:'var(--text-muted)', fontSize:11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="revenue" name="revenue" stroke="#f97316" fill="url(#revGrad2)" strokeWidth={2} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Popular Items + Stock Alerts */}
          <div className="grid-2" style={{ marginBottom:24 }}>
            {/* Popular Items Bar Chart */}
            <div className="chart-card">
              <div className="chart-header">
                <div>
                  <div className="chart-title">🏆 Top Selling Items</div>
                  <div className="chart-subtitle">By total quantity ordered</div>
                </div>
              </div>
              {popData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={popData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                    <XAxis type="number" tick={{ fill:'var(--text-muted)', fontSize:11 }} axisLine={false} tickLine={false} />
                    <YAxis dataKey="name" type="category" tick={{ fill:'var(--text-muted)', fontSize:11 }} width={110} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:8 }} />
                    <Bar dataKey="qty" name="Qty Sold" radius={[0,4,4,0]}>
                      {popData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="empty-state" style={{ padding:40 }}>
                  <div className="empty-icon">🍕</div>
                  <p>No sales data for this period</p>
                </div>
              )}
            </div>

            {/* Revenue by item — Pie */}
            <div className="chart-card">
              <div className="chart-header">
                <div>
                  <div className="chart-title">💰 Revenue Breakdown</div>
                  <div className="chart-subtitle">By menu item</div>
                </div>
              </div>
              {popData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={popData.slice(0, 6)}
                      dataKey="revenue"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      outerRadius={90}
                      label={({ name, percent }) => `${name.slice(0,12)} ${(percent*100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {popData.slice(0,6).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => `$${Number(v).toFixed(2)}`}
                      contentStyle={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:8 }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="empty-state" style={{ padding:40 }}>
                  <div className="empty-icon">📊</div>
                  <p>No revenue data for this period</p>
                </div>
              )}
            </div>
          </div>

          {/* Stock Alerts Table */}
          {stockAlerts && (
            <div className="card">
              <div className="section-title">⚠️ Low Stock Alerts ({stockAlerts.count})</div>
              {stockAlerts.count === 0 ? (
                <div className="alert alert-success">✅ All inventory items are above minimum thresholds.</div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th>Unit</th>
                        <th>In Stock</th>
                        <th>Minimum</th>
                        <th>Deficit</th>
                        <th>Supplier</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stockAlerts.items.map(item => (
                        <tr key={item.id}>
                          <td className="font-bold">{item.name}</td>
                          <td>{item.unit}</td>
                          <td className="text-red font-bold">{item.quantity_in_stock}</td>
                          <td>{item.minimum_threshold}</td>
                          <td className="text-red">
                            {Math.max(0, item.minimum_threshold - item.quantity_in_stock).toFixed(2)}
                          </td>
                          <td style={{ color:'var(--text-muted)' }}>{item.supplier || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Popular Items Table */}
          {popData.length > 0 && (
            <div className="card" style={{ marginTop:20 }}>
              <div className="section-title">🏆 Popular Items Detail</div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Item</th>
                      <th>Qty Sold</th>
                      <th>Revenue</th>
                      <th>Orders</th>
                    </tr>
                  </thead>
                  <tbody>
                    {popularItems.items.map((item, i) => (
                      <tr key={i}>
                        <td>
                          <span style={{ fontSize:18 }}>
                            {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i+1}`}
                          </span>
                        </td>
                        <td className="font-bold">{item.menu_item__name}</td>
                        <td>{item.total_quantity}</td>
                        <td className="text-accent font-bold">${parseFloat(item.total_revenue||0).toFixed(2)}</td>
                        <td>{item.order_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
