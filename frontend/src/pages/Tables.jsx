import { useEffect, useState } from 'react';
import { getTables, createTable, updateTable, deleteTable } from '../api/tablesApi';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

const STATUS_OPTIONS = ['available','occupied','reserved','maintenance'];
const STATUS_COLORS = { available:'green', occupied:'red', reserved:'blue', maintenance:'yellow' };

const EMPTY_FORM = { number: '', capacity: '', location: '', status: 'available', notes: '' };

export default function Tables() {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState('');

  const fetchData = async () => {
    try {
      const res = await getTables();
      setTables(res.data.results || res.data);
    } catch { toast.error('Failed to load tables'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setModal(true); };
  const openEdit = (t) => {
    setEditing(t);
    setForm({ number: t.number, capacity: t.capacity, location: t.location, status: t.status, notes: t.notes });
    setModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, number: parseInt(form.number), capacity: parseInt(form.capacity) };
      if (editing) { await updateTable(editing.id, payload); toast.success('Table updated!'); }
      else { await createTable(payload); toast.success('Table added!'); }
      setModal(false);
      fetchData();
    } catch (err) { toast.error(err.response?.data?.detail || 'Save failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Remove this table?')) return;
    try { await deleteTable(id); toast.success('Removed'); fetchData(); }
    catch { toast.error('Delete failed'); }
  };

  const handleStatusChange = async (t, status) => {
    try { await updateTable(t.id, { status }); toast.success(`Table #${t.number} → ${status}`); fetchData(); }
    catch { toast.error('Update failed'); }
  };

  const filtered = filter ? tables.filter(t => t.status === filter) : tables;
  const counts = STATUS_OPTIONS.reduce((acc, s) => ({ ...acc, [s]: tables.filter(t => t.status === s).length }), {});

  if (loading) return <LoadingSpinner text="Loading tables…" />;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>🪑 Tables</h2>
          <p>{tables.length} tables total</p>
        </div>
        <button id="add-table-btn" className="btn btn-primary" onClick={openCreate}>➕ Add Table</button>
      </div>

      {/* Summary Pills */}
      <div style={{ display:'flex', gap:10, marginBottom:20, flexWrap:'wrap' }}>
        <button className={`btn ${filter === '' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter('')}>
          All ({tables.length})
        </button>
        {STATUS_OPTIONS.map(s => (
          <button key={s} className={`btn ${filter === s ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilter(s === filter ? '' : s)}>
            {s.charAt(0).toUpperCase()+s.slice(1)} ({counts[s]||0})
          </button>
        ))}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🪑</div>
          <h4>No tables found</h4>
          <button className="btn btn-primary" onClick={openCreate}>Add First Table</button>
        </div>
      ) : (
        <div className="grid-tables">
          {filtered.map(t => (
            <div key={t.id} className={`table-card ${t.status}`} onClick={() => openEdit(t)}
              title="Click to edit">
              <div className="table-number">#{t.number}</div>
              <div className="table-cap">👥 {t.capacity} seats</div>
              <div className="table-location">{t.location || 'Indoor'}</div>
              <div style={{ marginTop:10 }}>
                <span className={`badge badge-${t.status}`}>{t.status}</span>
              </div>
              <div style={{ marginTop:10, display:'flex', gap:6, justifyContent:'center' }}
                onClick={e => e.stopPropagation()}>
                {STATUS_OPTIONS.filter(s => s !== t.status).map(s => (
                  <button key={s} className="btn btn-ghost" style={{ fontSize:10, padding:'3px 7px' }}
                    onClick={() => handleStatusChange(t, s)}>
                    {s==='available'?'✅':s==='occupied'?'🔴':s==='reserved'?'📅':'🔧'}
                  </button>
                ))}
                <button className="btn btn-danger" style={{ fontSize:10, padding:'3px 7px' }}
                  onClick={() => handleDelete(t.id)}>🗑</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3>{editing ? `✏️ Edit Table #${editing.number}` : '➕ New Table'}</h3>
              <button className="modal-close" onClick={() => setModal(false)}>×</button>
            </div>
            <form onSubmit={handleSave} style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Table Number *</label>
                  <input id="table-number" type="number" min="1" className="form-input" value={form.number}
                    onChange={e => setForm({...form, number:e.target.value})} required placeholder="e.g. 1" />
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity *</label>
                  <input id="table-capacity" type="number" min="1" className="form-input" value={form.capacity}
                    onChange={e => setForm({...form, capacity:e.target.value})} required placeholder="No. of seats" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Location</label>
                  <input id="table-location" className="form-input" value={form.location}
                    onChange={e => setForm({...form, location:e.target.value})} placeholder="Indoor / Patio / Bar…" />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select id="table-status" className="form-select" value={form.status}
                    onChange={e => setForm({...form, status:e.target.value})}>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes}
                  onChange={e => setForm({...form, notes:e.target.value})} placeholder="Internal notes…" />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? '⏳ Saving…' : (editing ? '💾 Save' : '➕ Add Table')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
