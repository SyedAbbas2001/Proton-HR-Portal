// Shown when the employee list could not be loaded
export default function LoadError({ message, onRetry }) {
  return (
    <div className="card">
      <div className="empty">
        <h3>Something went wrong</h3>
        <p style={{ margin: "0 0 16px" }}>{message}</p>
        <button className="btn btn-secondary" onClick={onRetry}>Try again</button>
      </div>
    </div>
  );
}
