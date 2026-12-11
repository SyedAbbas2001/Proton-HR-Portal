const LABELS = { active: "Active", resigned: "Resigned", terminated: "Terminated" };

export default function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{LABELS[status] || "Active"}</span>;
}
