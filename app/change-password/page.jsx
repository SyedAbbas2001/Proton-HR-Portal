"use client";
import { useRouter } from "nextjs-toploader/app";
import AuthLayout from "@/components/AuthLayout";
import ChangePasswordForm from "@/components/ChangePasswordForm";
import useAccount from "@/components/useAccount";

export default function ChangePasswordPage() {
  const router = useRouter();
  const account = useAccount();

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
  }

  return (
    <AuthLayout>
      <div className="login-form">
        <div>
          <h1>Choose a new password</h1>
          <p className="muted">
            {account?.mustChangePassword === false
              ? "Pick a strong password you don't use anywhere else."
              : "You signed in with a temporary password. Set your own before you continue."}
          </p>
        </div>
        {/* wait for the account so the "no username in password" rule can be checked live */}
        {account ? (
          <ChangePasswordForm username={account.username} onSuccess={() => router.push("/dashboard")} />
        ) : (
          <div className="skeleton" style={{ height: 260, borderRadius: 12 }} />
        )}
        <button className="btn btn-secondary btn-block" onClick={logout}>Sign out</button>
      </div>
    </AuthLayout>
  );
}
