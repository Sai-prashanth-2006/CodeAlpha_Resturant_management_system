import { useEffect, useState } from 'react';
import { getMenuItems, getCategories, createMenuItem, updateMenuItem, deleteMenuItem } from '../api/menuApi';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

const EMPTY_FORM = {
  name: '', description: '', price: '', category: '', is_available: true, preparation_time_minutes: 15
};

export default function Menu() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    try {
      const [itemsRes, catRes] = await Promise.all([getMenuItems(), getCategories()]);
      setItems(itemsRes.data.results || itemsRes.data);
      setCategories(catRes.data.results || catRes.data);
    } catch (e) {
      toast.error('Failed to load menu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setModal(true); };
  const openEdit = (item) => {
    setEditing(item);
    setForm({
      name: item.name, description: item.description, price: item.price,
      category: item.category || '', is_available: item.is_available,
      preparation_time_minutes: item.preparation_time_minutes
    });
    setModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, price: parseFloat(form.price), category: form.category || null };
      if (editing) {
        await updateMenuItem(editing.id, payload);
        toast.success('Menu item updated!');
      } else {
        await createMenuItem(payload);
        toast.success('Menu item added!');
      }
      setModal(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this item?')) return;
    try {
      await deleteMenuItem(id);
      toast.success('Deleted');
      fetchData();
    } catch { toast.error('Delete failed'); }
  };

  const handleToggleAvailable = async (item) => {
    try {
      await updateMenuItem(item.id, { is_available: !item.is_available });
      toast.success(`${item.name} ${!item.is_available ? 'enabled' : 'disabled'}`);
      fetchData();
    } catch { toast.error('Update failed'); }
  };

  const filtered = items.filter(i => {
    const matchSearch = i.name.toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCat ? String(i.category) === filterCat : true;
    return matchSearch && matchCat;
  });

  if (loading) return <LoadingSpinner text="Loading menu…" />;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>🍽️ Menu</h2>
          <p>{items.length} items across {categories.length} categories</p>
        </div>
        <button id="add-menu-item" className="btn btn-primary" onClick={openCreate}>➕ Add Item</button>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input
            id="menu-search"
            className="form-input"
            placeholder="Search items…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select
          id="menu-filter-cat"
          className="form-select"
          style={{ width: 180 }}
          value={filterCat}
          onChange={e => setFilterCat(e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map(c => (
            <option key={c.id} value={String(c.id)}>{c.name}</option>
          ))}
        </select>
        <span className="text-muted" style={{ fontSize: 13 }}>
          Showing {filtered.length} item{filtered.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🍽️</div>
          <h4>No items found</h4>
          <p>Add your first menu item to get started</p>
          <button className="btn btn-primary" onClick={openCreate}>➕ Add Item</button>
        </div>
      ) : (
        <div className="grid-auto">
          {filtered.map(item => {
            const cat = categories.find(c => c.id === item.category);
            return (
              <div key={item.id} className={`menu-card ${!item.is_available ? 'unavailable' : ''}`}
                style={{ opacity: item.is_available ? 1 : 0.6 }}>
                <div className="menu-card-img">🍴</div>
                <div className="menu-card-body">
                  {cat && <div className="menu-card-cat">{cat.name}</div>}
                  <div className="menu-card-name">{item.name}</div>
                  <div className="menu-card-desc">{item.description || 'No description'}</div>
                </div>
                <div className="menu-card-footer">
                  <div>
                    <div className="menu-price">${parseFloat(item.price).toFixed(2)}</div>
                    <div className="menu-prep">⏱ {item.preparation_time_minutes} min</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <label className="toggle" title={item.is_available ? 'Disable' : 'Enable'}>
                      <input type="checkbox" checked={item.is_available} onChange={() => handleToggleAvailable(item)} />
                      <span className="toggle-slider"></span>
                    </label>
                    <button className="btn btn-ghost btn-icon" onClick={() => openEdit(item)} title="Edit">✏️</button>
                    <button className="btn btn-danger btn-icon" onClick={() => handleDelete(item.id)} title="Delete">🗑️</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3>{editing ? '✏️ Edit Menu Item' : '➕ New Menu Item'}</h3>
              <button className="modal-close" onClick={() => setModal(false)}>×</button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Item Name *</label>
                <input id="item-name" className="form-input" value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })} required placeholder="e.g. Grilled Salmon" />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Price ($) *</label>
                  <input id="item-price" type="number" step="0.01" min="0" className="form-input" value={form.price}
                    onChange={e => setForm({ ...form, price: e.target.value })} required placeholder="0.00" />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select id="item-category" className="form-select" value={form.category}
                    onChange={e => setForm({ ...form, category: e.target.value })}>
                    <option value="">— None —</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea id="item-description" className="form-textarea" value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Describe the dish…" />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Prep Time (min)</label>
                  <input id="item-prep" type="number" min="1" className="form-input"
                    value={form.preparation_time_minutes}
                    onChange={e => setForm({ ...form, preparation_time_minutes: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Available?</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 10 }}>
                    <label className="toggle">
                      <input type="checkbox" checked={form.is_available}
                        onChange={e => setForm({ ...form, is_available: e.target.checked })} />
                      <span className="toggle-slider"></span>
                    </label>
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      {form.is_available ? 'Available' : 'Unavailable'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? '⏳ Saving…' : (editing ? '💾 Save Changes' : '➕ Add Item')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
