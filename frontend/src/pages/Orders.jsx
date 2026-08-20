import { useEffect, useState } from 'react';
import { getOrders, createOrder, updateOrderStatus, deleteOrder } from '../api/ordersApi';
import { getTables } from '../api/tablesApi';
import { getMenuItems } from '../api/menuApi';
import LoadingSpinner from '../components/LoadingSpinner';
import OrderStatusBadge from '../components/OrderStatusBadge';
import toast from 'react-hot-toast';

const STATUS_FLOW = ['pending','confirmed','preparing','ready','served','paid'];
const STATUS_OPTIONS = ['pending','confirmed','preparing','ready','served','paid','cancelled'];

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [tables, setTables] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false);
  const [detailModal, setDetailModal] = useState(null);
  const [saving, setSaving] = useState(false);

  // new order form
  const [form, setForm] = useState({ table: '', notes: '', items: [] });
  const [cartItem, setCartItem] = useState({ menu_item: '', quantity: 1, special_instructions: '' });

  const fetchData = async () => {
    try {
      const [o, t, m] = await Promise.all([
        getOrders({ ordering: '-created_at' }),
        getTables(),
        getMenuItems(),
      ]);
      setOrders(o.data.results || o.data);
      setTables(t.data.results || t.data);
      setMenuItems(m.data.results || m.data);
    } catch { toast.error('Failed to load orders'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const filtered = orders.filter(o => {
    const matchStatus = filterStatus ? o.status === filterStatus : true;
    const matchSearch = search ? `${o.id}`.includes(search) || o.status.includes(search) : true;
    return matchStatus && matchSearch;
  });

  const addToCart = () => {
    if (!cartItem.menu_item) return;
    const mi = menuItems.find(m => String(m.id) === String(cartItem.menu_item));
    setForm(prev => ({
      ...prev,
      items: [...prev.items, {
        menu_item: parseInt(cartItem.menu_item),
        quantity: parseInt(cartItem.quantity),
        special_instructions: cartItem.special_instructions,
        _name: mi?.name, _price: mi?.price
      }]
    }));
    setCartItem({ menu_item: '', quantity: 1, special_instructions: '' });
  };

  const removeFromCart = (idx) => {
    setForm(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== idx) }));
  };

  const cartTotal = form.items.reduce((s, i) => {
    const mi = menuItems.find(m => m.id === i.menu_item);
    return s + (parseFloat(mi?.price || i._price || 0) * i.quantity);
  }, 0);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (form.items.length === 0) { toast.error('Add at least one item'); return; }
    setSaving(true);
    try {
      const payload = {
        table: form.table || null,
        notes: form.notes,
        items: form.items.map(i => ({ menu_item: i.menu_item, quantity: i.quantity, special_instructions: i.special_instructions }))
      };
      await createOrder(payload);
      toast.success('Order placed!');
      setModal(false);
      setForm({ table: '', notes: '', items: [] });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to place order');
    } finally { setSaving(false); }
  };

  const handleStatusUpdate = async (id, newStatus) => {
    try {
      await updateOrderStatus(id, newStatus);
      toast.success(`Status → ${newStatus}`);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.status?.[0] || 'Status update failed');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Cancel this order?')) return;
    try { await deleteOrder(id); toast.success('Order removed'); fetchData(); }
    catch { toast.error('Failed'); }
  };

  if (loading) return <LoadingSpinner text="Loading orders…" />;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>🧾 Orders</h2>
          <p>{orders.length} total orders</p>
        </div>
        <button id="new-order-btn" className="btn btn-primary" onClick={() => setModal(true)}>➕ New Order</button>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input className="form-input" placeholder="Search by ID or status…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="form-select" style={{ width: 160 }} value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}>
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <span className="text-muted" style={{ fontSize: 13 }}>{filtered.length} orders</span>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🧾</div>
          <h4>No orders found</h4>
          <button className="btn btn-primary" onClick={() => setModal(true)}>Place First Order</button>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Table</th>
                <th>Status</th>
                <th>Items</th>
                <th>Total</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(order => (
                <tr key={order.id}>
                  <td><span className="font-bold text-accent">#{order.id}</span></td>
                  <td>{order.table ? `Table #${order.table}` : '🥡 Takeaway'}</td>
                  <td><OrderStatusBadge status={order.status} /></td>
                  <td>{order.items?.length ?? '—'}</td>
                  <td className="font-bold">${parseFloat(order.total_amount || 0).toFixed(2)}</td>
                  <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {new Date(order.created_at).toLocaleString([], { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' })}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => setDetailModal(order)}>👁 View</button>
                      {order.status !== 'paid' && order.status !== 'cancelled' && (
                        <select className="form-select" style={{ width: 130, fontSize: 12, padding: '5px 8px' }}
                          value={order.status}
                          onChange={e => handleStatusUpdate(order.id, e.target.value)}>
                          {STATUS_FLOW.map(s => <option key={s} value={s}>{s}</option>)}
                          <option value="cancelled">cancelled</option>
                        </select>
                      )}
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(order.id)}>🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* New Order Modal */}
      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal modal-lg">
            <div className="modal-header">
              <h3>➕ Place New Order</h3>
              <button className="modal-close" onClick={() => setModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate} style={{ display:'flex', flexDirection:'column', gap: 16 }}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Table (leave empty for takeaway)</label>
                  <select id="order-table" className="form-select" value={form.table}
                    onChange={e => setForm({ ...form, table: e.target.value })}>
                    <option value="">🥡 Takeaway</option>
                    {tables.filter(t => t.status === 'available' || t.status === 'occupied').map(t => (
                      <option key={t.id} value={t.id}>
                        Table #{t.number} ({t.capacity} seats) — {t.status}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes for kitchen</label>
                  <input className="form-input" value={form.notes}
                    onChange={e => setForm({ ...form, notes: e.target.value })}
                    placeholder="Allergies, special requests…" />
                </div>
              </div>

              <div className="divider" />
              <div className="section-title">🍴 Add Items</div>

              <div className="form-row-3" style={{ alignItems: 'flex-end' }}>
                <div className="form-group">
                  <label className="form-label">Menu Item *</label>
                  <select id="order-menu-item" className="form-select" value={cartItem.menu_item}
                    onChange={e => setCartItem({ ...cartItem, menu_item: e.target.value })}>
                    <option value="">— Select item —</option>
                    {menuItems.filter(m => m.is_available).map(m => (
                      <option key={m.id} value={m.id}>{m.name} — ${parseFloat(m.price).toFixed(2)}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Qty</label>
                  <input type="number" min="1" className="form-input" value={cartItem.quantity}
                    onChange={e => setCartItem({ ...cartItem, quantity: e.target.value })} />
                </div>
                <button type="button" className="btn btn-secondary" onClick={addToCart}>➕ Add</button>
              </div>

              {form.items.length > 0 && (
                <div style={{ background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)', padding: 16 }}>
                  {form.items.map((item, idx) => {
                    const mi = menuItems.find(m => m.id === item.menu_item);
                    return (
                      <div key={idx} className="order-item-row">
                        <div className="order-item-qty">{item.quantity}x</div>
                        <div className="order-item-name">{item._name || mi?.name}</div>
                        <div className="order-item-price">
                          ${(parseFloat(item._price || mi?.price || 0) * item.quantity).toFixed(2)}
                        </div>
                        <button type="button" className="btn btn-danger btn-icon btn-sm"
                          onClick={() => removeFromCart(idx)}>✕</button>
                      </div>
                    );
                  })}
                  <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)', display:'flex', justifyContent:'space-between', fontWeight:700 }}>
                    <span>Total</span>
                    <span className="text-accent">${cartTotal.toFixed(2)}</span>
                  </div>
                </div>
              )}

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || form.items.length === 0}>
                  {saving ? '⏳ Placing…' : '✅ Place Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setDetailModal(null)}>
          <div className="modal">
            <div className="modal-header">
              <h3>Order #{detailModal.id}</h3>
              <button className="modal-close" onClick={() => setDetailModal(null)}>×</button>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
              <div style={{ display:'flex', gap:16, flexWrap:'wrap' }}>
                <div><span className="text-muted" style={{fontSize:12}}>Table</span><br/><strong>{detailModal.table ? `#${detailModal.table}` : 'Takeaway'}</strong></div>
                <div><span className="text-muted" style={{fontSize:12}}>Status</span><br/><OrderStatusBadge status={detailModal.status} /></div>
                <div><span className="text-muted" style={{fontSize:12}}>Total</span><br/><strong className="text-accent">${parseFloat(detailModal.total_amount||0).toFixed(2)}</strong></div>
                <div><span className="text-muted" style={{fontSize:12}}>Created</span><br/><strong style={{fontSize:13}}>{new Date(detailModal.created_at).toLocaleString()}</strong></div>
              </div>
              {detailModal.notes && (
                <div className="alert alert-info">📝 {detailModal.notes}</div>
              )}
              <div className="divider" />
              <div className="section-title">Items</div>
              {detailModal.items?.map((item, i) => (
                <div key={i} className="order-item-row">
                  <div className="order-item-qty">{item.quantity}x</div>
                  <div className="order-item-name">{item.menu_item_name || `Item #${item.menu_item}`}</div>
                  <div className="order-item-price">${(parseFloat(item.unit_price||0)*item.quantity).toFixed(2)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
