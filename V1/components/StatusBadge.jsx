export default function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{status === "resigned" ? "Resigned" : "Active"}</span>;
}
