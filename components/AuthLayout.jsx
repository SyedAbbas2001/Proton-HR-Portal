// Two-panel layout used by the login and change-password pages (no sidebar)
export default function AuthLayout({ children }) {
  return (
    <div className="login-page">
      <div className="login-hero">
        <div className="sidebar-brand" style={{ padding: 0 }}>
          <div className="brand-mark">P</div>
          <div className="brand-name" style={{ fontSize: 18 }}>Proton Effect</div>
        </div>
        <div>
          <h2>People, records and letters in one place.</h2>
          <p>Manage employee details, emergency contacts and experience letters from a single HR workspace.</p>
        </div>
        <div style={{ opacity: 0.8, fontSize: 13 }}>HR Portal</div>
      </div>
      <div className="login-panel">{children}</div>
    </div>
  );
}
