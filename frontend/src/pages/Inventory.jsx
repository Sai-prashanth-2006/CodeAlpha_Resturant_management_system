import { useEffect, useState } from 'react';
import {
  getInventory, createInventoryItem, updateInventoryItem, deleteInventoryItem, restockItem
} from '../api/inventoryApi';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

const EMPTY_FORM = {
  name: '', unit: '', quantity_in_stock: 0, minimum_threshold: 0,
  cost_per_unit: '', supplier: ''
};

export default function Inventory() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showLowOnly, setShowLowOnly] = useState(false);
  const [modal, setModal] = useState(false);
  const [restockModal, setRestockModal] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [restockForm, setRestockForm] = useState({ quantity: '', note: '' });
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    try {
      const res = await getInventory(showLowOnly ? { low_stock: true } : {});
      setItems(res.data.results || res.data);
    } catch { toast.error('Failed to load inventory'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [showLowOnly]);

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setModal(true); };
  const openEdit = (item) => {
    setEditing(item);
    setForm({
      name: item.name, unit: item.unit, quantity_in_stock: item.quantity_in_stock,
      minimum_threshold: item.minimum_threshold, cost_per_unit: item.cost_per_unit, supplier: item.supplier
    });
    setModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        quantity_in_stock: parseFloat(form.quantity_in_stock),
        minimum_threshold: parseFloat(form.minimum_threshold),
        cost_per_unit: parseFloat(form.cost_per_unit)
      };
      if (editing) { await updateInventoryItem(editing.id, payload); toast.success('Item updated!'); }
      else { await createInventoryItem(payload); toast.success('Item added to inventory!'); }
      setModal(false);
      fetchData();
    } catch (err) { toast.error(err.response?.data?.detail || 'Save failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Remove this item from inventory?')) return;
    try { await deleteInventoryItem(id); toast.success('Removed'); fetchData(); }
    catch { toast.error('Delete failed'); }
  };

  const handleRestock = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await restockItem(restockModal.id, restockForm.quantity, restockForm.note);
      toast.success(`Restocked ${restockModal.name}!`);
      setRestockModal(null);
      setRestockForm({ quantity: '', note: '' });
      fetchData();
    } catch (err) { toast.error(err.response?.data?.detail || 'Restock failed'); }
    finally { setSaving(false); }
  };

  const filtered = items.filter(i =>
    i.name.toLowerCase().includes(search.toLowerCase()) ||
    (i.supplier || '').toLowerCase().includes(search.toLowerCase())
  );

  const lowCount = items.filter(i => i.is_low_stock).length;

  const getStockPct = (item) => {
    if (!item.minimum_threshold || item.minimum_threshold === 0) return 100;
    return Math.min(100, Math.round((item.quantity_in_stock / (item.minimum_threshold * 2)) * 100));
  };

  const getStockColor = (item) => {
    const pct = getStockPct(item);
    if (pct <= 50) return 'var(--red)';
    if (pct <= 75) return 'var(--yellow)';
    return 'var(--green)';
  };

  if (loading) return <LoadingSpinner text="Loading inventory…" />;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>📦 Inventory</h2>
          <p>{items.length} items • {lowCount > 0 && <span className="text-red">⚠️ {lowCount} low stock</span>}</p>
        </div>
        <button id="add-inventory-btn" className="btn btn-primary" onClick={openCreate}>➕ Add Item</button>
      </div>

      {lowCount > 0 && (
        <div className="alert alert-warning" style={{ marginBottom: 16 }}>
          ⚠️ <strong>{lowCount} item{lowCount > 1 ? 's' : ''}</strong> {lowCount > 1 ? 'are' : 'is'} below minimum stock threshold and need{lowCount === 1 ? 's' : ''} restocking.
        </div>
      )}

      {/* Filters */}
      <div className="filters-bar">
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input className="form-input" placeholder="Search by name or supplier…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <label style={{ display:'flex', alignItems:'center', gap:8, fontSize:13, cursor:'pointer', color:'var(--text-secondary)' }}>
          <label className="toggle">
            <input type="checkbox" checked={showLowOnly} onChange={e => setShowLowOnly(e.target.checked)} />
            <span className="toggle-slider"></span>
          </label>
          Low stock only
        </label>
        <span className="text-muted" style={{ fontSize:13 }}>{filtered.length} items</span>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📦</div>
          <h4>No inventory items</h4>
          <button className="btn btn-primary" onClick={openCreate}>Add First Item</button>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Supplier</th>
                <th>Stock Level</th>
                <th>Unit</th>
                <th>Min Threshold</th>
                <th>Cost/Unit</th>
                <th>Stock Value</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(item => (
                <tr key={item.id}>
                  <td className="font-bold">{item.name}</td>
                  <td style={{ color:'var(--text-muted)', fontSize:13 }}>{item.supplier || '—'}</td>
                  <td>
                    <div className="stock-bar-wrap">
                      <div className="stock-bar">
                        <div className="stock-bar-fill"
                          style={{ width:`${getStockPct(item)}%`, background: getStockColor(item) }} />
                      </div>
                      <span className="stock-val" style={{ color: getStockColor(item) }}>
                        {item.quantity_in_stock}
                      </span>
                    </div>
                  </td>
                  <td>{item.unit}</td>
                  <td>{item.minimum_threshold}</td>
                  <td>${parseFloat(item.cost_per_unit||0).toFixed(2)}</td>
                  <td className="font-bold">${parseFloat(item.stock_value||0).toFixed(2)}</td>
                  <td>
                    <span className={`badge badge-${item.is_low_stock ? 'low' : 'ok'}`}>
                      {item.is_low_stock ? '⚠ Low' : '✓ OK'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display:'flex', gap:6 }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => { setRestockModal(item); setRestockForm({ quantity:'', note:'' }); }}>
                        📥 Restock
                      </button>
                      <button className="btn btn-ghost btn-sm" onClick={() => openEdit(item)}>✏️</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(item.id)}>🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add/Edit Modal */}
      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3>{editing ? '✏️ Edit Item' : '➕ New Inventory Item'}</h3>
              <button className="modal-close" onClick={() => setModal(false)}>×</button>
            </div>
            <form onSubmit={handleSave} style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Item Name *</label>
                  <input id="inv-name" className="form-input" value={form.name}
                    onChange={e => setForm({...form, name:e.target.value})} required placeholder="e.g. Chicken Breast" />
                </div>
                <div className="form-group">
                  <label className="form-label">Unit *</label>
                  <input id="inv-unit" className="form-input" value={form.unit}
                    onChange={e => setForm({...form, unit:e.target.value})} required placeholder="kg, L, pcs…" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Quantity in Stock</label>
                  <input id="inv-qty" type="number" step="0.01" min="0" className="form-input"
                    value={form.quantity_in_stock}
                    onChange={e => setForm({...form, quantity_in_stock:e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Minimum Threshold</label>
                  <input id="inv-min" type="number" step="0.01" min="0" className="form-input"
                    value={form.minimum_threshold}
                    onChange={e => setForm({...form, minimum_threshold:e.target.value})} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Cost per Unit ($)</label>
                  <input id="inv-cost" type="number" step="0.01" min="0" className="form-input"
                    value={form.cost_per_unit}
                    onChange={e => setForm({...form, cost_per_unit:e.target.value})} placeholder="0.00" />
                </div>
                <div className="form-group">
                  <label className="form-label">Supplier</label>
                  <input id="inv-supplier" className="form-input" value={form.supplier}
                    onChange={e => setForm({...form, supplier:e.target.value})} placeholder="Supplier name" />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? '⏳ Saving…' : (editing ? '💾 Update' : '➕ Add Item')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Restock Modal */}
      {restockModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setRestockModal(null)}>
          <div className="modal" style={{ maxWidth: 420 }}>
            <div className="modal-header">
              <h3>📥 Restock — {restockModal.name}</h3>
              <button className="modal-close" onClick={() => setRestockModal(null)}>×</button>
            </div>
            <div style={{ marginBottom:16, padding:'12px 16px', background:'var(--bg-secondary)', borderRadius:'var(--radius-sm)' }}>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:13 }}>
                <span className="text-muted">Current stock</span>
                <strong>{restockModal.quantity_in_stock} {restockModal.unit}</strong>
              </div>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:13, marginTop:4 }}>
                <span className="text-muted">Minimum threshold</span>
                <strong>{restockModal.minimum_threshold} {restockModal.unit}</strong>
              </div>
            </div>
            <form onSubmit={handleRestock} style={{ display:'flex', flexDirection:'column', gap:14 }}>
              <div className="form-group">
                <label className="form-label">Add Quantity ({restockModal.unit}) *</label>
                <input id="restock-qty" type="number" step="0.01" min="0.01" className="form-input"
                  value={restockForm.quantity}
                  onChange={e => setRestockForm({...restockForm, quantity:e.target.value})} required placeholder="0" />
              </div>
              <div className="form-group">
                <label className="form-label">Note (optional)</label>
                <input className="form-input" value={restockForm.note}
                  onChange={e => setRestockForm({...restockForm, note:e.target.value})} placeholder="e.g. Weekly delivery" />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setRestockModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? '⏳…' : '📥 Confirm Restock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
