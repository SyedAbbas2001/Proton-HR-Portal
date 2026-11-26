"use client";
import { useState } from "react";
import { Check, Circle, Eye, EyeOff } from "lucide-react";
import { passwordChecks } from "@/lib/passwordPolicy.mjs";

// Input with a show/hide button
function PasswordInput({ value, onChange, autoComplete, autoFocus }) {
  const [show, setShow] = useState(false);
  return (
    <div className="input-wrap">
      <input
        className="field"
        type={show ? "text" : "password"}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        required
      />
      <button type="button" className="input-toggle" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}>
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

// username = used for the "must not contain your username" rule
// onSuccess = called after the password was changed
export default function ChangePasswordForm({ username = "", onSuccess }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const checks = passwordChecks(next, username);
  const allOk = checks.every((c) => c.ok);
  const matches = next.length > 0 && next === confirm;

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!allOk) return setError("The new password does not meet all the rules yet");
    if (!matches) return setError("The new password and the confirmation do not match");

    setSaving(true);
    const res = await fetch("/api/account/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: current, newPassword: next }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);

    if (!res.ok) return setError(data.error || "Could not change the password");
    setCurrent(""); setNext(""); setConfirm("");
    onSuccess?.();
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 16 }}>
      <div>
        <label className="label">Current password</label>
        <PasswordInput value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />
      </div>
      <div>
        <label className="label">New password</label>
        <PasswordInput value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
        <ul className="pw-checks">
          {checks.map((c) => (
            <li key={c.label} className={c.ok ? "ok" : ""}>
              {c.ok ? <Check size={14} /> : <Circle size={14} />} {c.label}
            </li>
          ))}
        </ul>
      </div>
      <div>
        <label className="label">Confirm new password</label>
        <PasswordInput value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
        {confirm && !matches && <div className="hint" style={{ color: "var(--danger)" }}>Passwords do not match</div>}
      </div>
      {error && <div className="alert">{error}</div>}
      <div>
        <button className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Update password"}</button>
      </div>
    </form>
  );
}
