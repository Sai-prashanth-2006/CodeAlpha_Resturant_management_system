export default function LoadingSpinner({ text = 'Loading...' }) {
  return (
    <div className="loading-state">
      <div className="spinner" />
      <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{text}</span>
    </div>
  );
}
