"use client";
import { useEffect, useState } from "react";

// Loads the logged-in user's details ({ name, username, role, lastLoginAt, ... }) from /api/account/me
export default function useAccount() {
  const [account, setAccount] = useState(null);
  useEffect(() => {
    let alive = true;
    fetch("/api/account/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => alive && setAccount(data))
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  return account;
}
