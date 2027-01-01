// src/components/ui/StatCard.js
// A small dashboard card: icon + label + big number.

export default function StatCard({ icon, label, value, tone = "primary" }) {
  return (
    <div className="card stat">
      <div className={`stat-icon tone-${tone}`}>{icon}</div>
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
      </div>
    </div>
  );
}
