import { useEffect, useState } from 'react';
import { getReservations, createReservation, updateReservation, deleteReservation } from '../api/reservationsApi';
import { getTables } from '../api/tablesApi';
import LoadingSpinner from '../components/LoadingSpinner';
import OrderStatusBadge from '../components/OrderStatusBadge';
import toast from 'react-hot-toast';

const STATUS_OPTIONS = ['pending','confirmed','cancelled','completed','no_show'];
const EMPTY_FORM = {
  table: '', customer_name: '', customer_phone: '', customer_email: '',
  party_size: 2, reservation_date: '', reservation_time: '', duration_hours: 2.0, notes: '', status: 'pending'
};

export default function Reservations() {
  const [reservations, setReservations] = useState([]);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');

  const fetchData = async () => {
    try {
      const [r, t] = await Promise.all([getReservations(), getTables()]);
      setReservations(r.data.results || r.data);
      setTables(t.data.results || t.data);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, reservation_date: new Date().toISOString().slice(0,10) });
    setModal(true);
  };

  const openEdit = (r) => {
    setEditing(r);
    setForm({
      table: r.table, customer_name: r.customer_name, customer_phone: r.customer_phone,
      customer_email: r.customer_email, party_size: r.party_size,
      reservation_date: r.reservation_date, reservation_time: r.reservation_time,
      duration_hours: r.duration_hours, notes: r.notes, status: r.status
    });
    setModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, party_size: parseInt(form.party_size), duration_hours: parseFloat(form.duration_hours) };
      if (editing) { await updateReservation(editing.id, payload); toast.success('Updated!'); }
      else { await createReservation(payload); toast.success('Reservation created!'); }
      setModal(false);
      fetchData();
    } catch (err) {
      const data = err.response?.data;
      const msg = typeof data === 'object' ? JSON.stringify(data) : 'Save failed';
      toast.error(msg);
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this reservation?')) return;
    try { await deleteReservation(id); toast.success('Deleted'); fetchData(); }
    catch { toast.error('Delete failed'); }
  };

  const handleStatusChange = async (id, status) => {
    try { await updateReservation(id, { status }); toast.success(`Status → ${status}`); fetchData(); }
    catch { toast.error('Update failed'); }
  };

  const filtered = filterStatus ? reservations.filter(r => r.status === filterStatus) : reservations;

  if (loading) return <LoadingSpinner text="Loading reservations…" />;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>📅 Reservations</h2>
          <p>{reservations.length} total reservations</p>
        </div>
        <button id="add-reservation-btn" className="btn btn-primary" onClick={openCreate}>➕ New Reservation</button>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <select className="form-select" style={{ width: 180 }} value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}>
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
        </select>
        <span className="text-muted" style={{ fontSize:13 }}>{filtered.length} reservations</span>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📅</div>
          <h4>No reservations found</h4>
          <button className="btn btn-primary" onClick={openCreate}>Create First Reservation</button>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Table</th>
                <th>Date & Time</th>
                <th>Party</th>
                <th>Duration</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => (
                <tr key={r.id}>
                  <td>
                    <div className="font-bold">{r.customer_name}</div>
                    <div style={{ fontSize:12, color:'var(--text-muted)' }}>
                      📱 {r.customer_phone}
                      {r.customer_email && ` • ${r.customer_email}`}
                    </div>
                  </td>
                  <td>Table #{r.table}</td>
                  <td>
                    <div>{r.reservation_date}</div>
                    <div style={{ fontSize:12, color:'var(--text-muted)' }}>🕐 {r.reservation_time}</div>
                  </td>
                  <td>👥 {r.party_size}</td>
                  <td>{r.duration_hours}h</td>
                  <td><OrderStatusBadge status={r.status} /></td>
                  <td>
                    <div style={{ display:'flex', gap:6 }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => openEdit(r)}>✏️</button>
                      <select className="form-select" style={{ width:120, fontSize:11, padding:'4px 6px' }}
                        value={r.status} onChange={e => handleStatusChange(r.id, e.target.value)}>
                        {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
                      </select>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(r.id)}>🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal modal-lg">
            <div className="modal-header">
              <h3>{editing ? '✏️ Edit Reservation' : '📅 New Reservation'}</h3>
              <button className="modal-close" onClick={() => setModal(false)}>×</button>
            </div>
            <form onSubmit={handleSave} style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Customer Name *</label>
                  <input id="res-name" className="form-input" value={form.customer_name}
                    onChange={e => setForm({...form, customer_name:e.target.value})} required placeholder="Full name" />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input id="res-phone" className="form-input" value={form.customer_phone}
                    onChange={e => setForm({...form, customer_phone:e.target.value})} required placeholder="+1 555 0100" />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input id="res-email" type="email" className="form-input" value={form.customer_email}
                    onChange={e => setForm({...form, customer_email:e.target.value})} placeholder="optional" />
                </div>
                <div className="form-group">
                  <label className="form-label">Table *</label>
                  <select id="res-table" className="form-select" value={form.table}
                    onChange={e => setForm({...form, table:e.target.value})} required>
                    <option value="">— Select table —</option>
                    {tables.map(t => (
                      <option key={t.id} value={t.id}>Table #{t.number} ({t.capacity} seats) — {t.status}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row-3">
                <div className="form-group">
                  <label className="form-label">Date *</label>
                  <input id="res-date" type="date" className="form-input" value={form.reservation_date}
                    onChange={e => setForm({...form, reservation_date:e.target.value})} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Time *</label>
                  <input id="res-time" type="time" className="form-input" value={form.reservation_time}
                    onChange={e => setForm({...form, reservation_time:e.target.value})} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Party Size *</label>
                  <input id="res-party" type="number" min="1" className="form-input" value={form.party_size}
                    onChange={e => setForm({...form, party_size:e.target.value})} required />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Duration (hours)</label>
                  <input id="res-duration" type="number" min="0.5" step="0.5" className="form-input"
                    value={form.duration_hours}
                    onChange={e => setForm({...form, duration_hours:e.target.value})} />
                </div>
                {editing && (
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status}
                      onChange={e => setForm({...form, status:e.target.value})}>
                      {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
                    </select>
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Special Requests / Notes</label>
                <textarea className="form-textarea" value={form.notes}
                  onChange={e => setForm({...form, notes:e.target.value})} placeholder="Dietary requirements, allergies, special setup…" />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? '⏳ Saving…' : (editing ? '💾 Update' : '📅 Reserve')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
