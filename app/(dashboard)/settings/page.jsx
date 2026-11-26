"use client";
import PageHeader from "@/components/PageHeader";
import ChangePasswordForm from "@/components/ChangePasswordForm";
import { SettingsPageSkeleton } from "@/components/Skeletons";
import { useToast } from "@/components/Toast";
import useAccount from "@/components/useAccount";
import { initials } from "@/lib/utils";

const fmt = (d) =>
  d ? new Date(d).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";

export default function SettingsPage() {
  const toast = useToast();
  const account = useAccount();

  if (!account) return <SettingsPageSkeleton />;

  return (
    <>
      <PageHeader title="Settings" description="Your account and password." />

      <div className="profile-grid" style={{ marginTop: 0 }}>
        <div className="card">
          <div className="card-header"><h2>Account</h2></div>
          <div className="card-body">
            <div className="profile-head" style={{ marginBottom: 24 }}>
              <div className="avatar avatar-lg">{initials(account.name)}</div>
              <div className="grow">
                <h1 style={{ fontSize: 20 }}>{account.name}</h1>
                <div className="sub">@{account.username}</div>
              </div>
            </div>
            <dl className="info-grid">
              <div><dt>Role</dt><dd>{account.role === "admin" ? "Administrator" : "HR"}</dd></div>
              <div><dt>Last sign-in</dt><dd>{fmt(account.lastLoginAt)}</dd></div>
              <div><dt>Password last changed</dt><dd>{fmt(account.passwordChangedAt)}</dd></div>
            </dl>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2>Change password</h2>
              <p>You will stay signed in here. Any other browser will be signed out.</p>
            </div>
          </div>
          <div className="card-body">
            <ChangePasswordForm username={account.username} onSuccess={() => toast("Password updated")} />
          </div>
        </div>
      </div>
    </>
  );
}
