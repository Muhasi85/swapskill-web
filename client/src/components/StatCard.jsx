export default function StatCard({ title, value, hint, color = "#7c3aed" }) {
  return (
    <div className="stat-card" style={{ borderTop: `3px solid ${color}` }}>
      <p className="stat-hint">{title}</p>
      <p className="stat-value" style={{ color }}>{value}</p>
      <p className="stat-hint">{hint}</p>
    </div>
  );
}
