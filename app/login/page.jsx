"use client";
import { useState } from "react";
import { useRouter } from "nextjs-toploader/app"; // same as next/navigation, but also shows the top progress bar

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);

    if (!res.ok) return setError(data.error || "Login failed");
    router.push("/dashboard");
    router.refresh();
  }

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

      <div className="login-panel">
        <form className="login-form" onSubmit={submit}>
          <div>
            <h1>Sign in</h1>
            <p className="muted">For the HR team only.</p>
          </div>
          <div>
            <label className="label">Username</label>
            <input className="field" value={username} onChange={(e) => setUsername(e.target.value)} autoFocus autoComplete="username" />
          </div>
          <div>
            <label className="label">Password</label>
            <input className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </div>
          {error && <div className="alert">{error}</div>}
          <button className="btn btn-primary btn-block" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
