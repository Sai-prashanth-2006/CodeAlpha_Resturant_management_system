export default function StatCard({ icon, label, value, color = 'orange', change }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>{icon}</div>
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
        {change && <div className="stat-change">{change}</div>}
      </div>
    </div>
  );
}
