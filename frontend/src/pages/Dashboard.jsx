import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getOrders } from '../api/ordersApi';
import { getTables } from '../api/tablesApi';
import { getInventoryAlerts } from '../api/inventoryApi';
import { getDailySales, getPopularItems } from '../api/reportsApi';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import OrderStatusBadge from '../components/OrderStatusBadge';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar
} from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px' }}>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>{label}</p>
        <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--accent)' }}>
          ${Number(payload[0].value).toFixed(2)}
        </p>
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const [orders, setOrders] = useState([]);
  const [tables, setTables] = useState([]);
  const [alerts, setAlerts] = useState({ count: 0 });
  const [salesData, setSalesData] = useState(null);
  const [popularItems, setPopularItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [o, t, a] = await Promise.all([
          getOrders({ ordering: '-created_at' }),
          getTables(),
          getInventoryAlerts().catch(() => ({ data: { count: 0 } })),
        ]);
        setOrders(o.data.results || o.data);
        setTables(t.data.results || t.data);
        setAlerts(a.data);

        // Reports (admin only, may fail for non-admin)
        try {
          const [s, p] = await Promise.all([getDailySales(), getPopularItems({ limit: 5 })]);
          setSalesData(s.data);
          setPopularItems(p.data.items || []);
        } catch { /* not admin */ }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  if (loading) return <LoadingSpinner text="Loading dashboard…" />;

  const tablesList = Array.isArray(tables) ? tables : [];
  const ordersList = Array.isArray(orders) ? orders : [];
  const available = tablesList.filter(t => t.status === 'available').length;
  const occupied = tablesList.filter(t => t.status === 'occupied').length;
  const activeOrders = ordersList.filter(o => !['paid','cancelled'].includes(o.status)).length;
  const totalRevToday = ordersList
    .filter(o => o.status === 'paid' && o.created_at?.startsWith(new Date().toISOString().slice(0,10)))
    .reduce((s, o) => s + parseFloat(o.total_amount || 0), 0);

  const chartData = salesData?.daily_breakdown?.map(d => ({
    date: d.day?.slice(5),
    revenue: parseFloat(d.total_revenue || 0),
    orders: d.order_count,
  })) || [];

  const recentOrders = ordersList.slice(0, 6);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Dashboard</h2>
          <p>Welcome back! Here's what's happening today.</p>
        </div>
        <Link to="/orders" className="btn btn-primary">➕ New Order</Link>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <StatCard icon="📋" label="Active Orders" value={activeOrders} color="orange" />
        <StatCard icon="🪑" label="Tables Available" value={available} color="green" />
        <StatCard icon="🔴" label="Tables Occupied" value={occupied} color="red" />
        <StatCard icon="⚠️" label="Low Stock Alerts" value={alerts.count || 0} color="purple" />
        {salesData && (
          <StatCard
            icon="💰"
            label="Period Revenue"
            value={`$${Number(salesData.summary?.total_revenue || 0).toFixed(0)}`}
            color="blue"
          />
        )}
      </div>

      {/* Charts Row */}
      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="chart-card">
          <div className="chart-header">
            <div>
              <div className="chart-title">📈 Daily Revenue</div>
              <div className="chart-subtitle">Last 30 days (paid orders)</div>
            </div>
          </div>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="revenue" stroke="#f97316" fill="url(#revGrad)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state" style={{ padding: 40 }}>
              <div className="empty-icon">📊</div>
              <p>No sales data yet (admin only)</p>
            </div>
          )}
        </div>

        <div className="chart-card">
          <div className="chart-header">
            <div>
              <div className="chart-title">🏆 Popular Items</div>
              <div className="chart-subtitle">Top 5 by quantity sold</div>
            </div>
          </div>
          {popularItems.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={popularItems} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis dataKey="menu_item__name" type="category" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} width={90} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8 }} />
                <Bar dataKey="total_quantity" fill="#8b5cf6" radius={[0,4,4,0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state" style={{ padding: 40 }}>
              <div className="empty-icon">🍕</div>
              <p>No sales data yet</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div className="section-title" style={{ margin: 0 }}>🧾 Recent Orders</div>
          <Link to="/orders" className="btn btn-ghost btn-sm">View all →</Link>
        </div>
        {recentOrders.length === 0 ? (
          <div className="empty-state" style={{ padding: 30 }}>
            <div className="empty-icon">🧾</div>
            <h4>No orders yet</h4>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#ID</th>
                  <th>Table</th>
                  <th>Status</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map(order => (
                  <tr key={order.id}>
                    <td><span className="font-bold text-accent">#{order.id}</span></td>
                    <td>{order.table ? `Table #${order.table_number || order.table}` : '🥡 Takeaway'}</td>
                    <td><OrderStatusBadge status={order.status} /></td>
                    <td>{order.items?.length ?? '—'} items</td>
                    <td className="font-bold text-accent">${parseFloat(order.total_amount || 0).toFixed(2)}</td>
                    <td className="text-muted" style={{ fontSize: 12 }}>
                      {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Table Overview */}
      {tablesList.length > 0 && (
        <div className="card" style={{ marginTop: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div className="section-title" style={{ margin: 0 }}>🪑 Table Overview</div>
            <Link to="/tables" className="btn btn-ghost btn-sm">Manage →</Link>
          </div>
          <div className="grid-tables">
            {tablesList.slice(0, 12).map(t => (
              <div key={t.id} className={`table-card ${t.status}`}>
                <div className="table-number">#{t.number}</div>
                <div className="table-cap">👥 {t.capacity} seats</div>
                <div className="table-location">{t.location || 'Indoor'}</div>
                <div style={{ marginTop: 8 }}>
                  <span className={`badge badge-${t.status}`}>{t.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
