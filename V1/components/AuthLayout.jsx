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
          <img src="https://proton-effect-website.vercel.app/assets/images/ProtonEffect%20logo.png" alt="Logo" style={{ width: 200, height: 'auto' }} />
          
          <p>Manage Employee details, <br/>emergency contacts.</p>
        </div>
        <div style={{ opacity: 0.8, fontSize: 13 }}>HR Portal</div>
      </div>
      <div className="login-panel">{children}</div>
    </div>
  );
}
