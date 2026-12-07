"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const EmployeesContext = createContext(null);

// Fetches the employee list ONCE for the whole dashboard and shares it between pages.
// Moving from Dashboard to Employees to Letters therefore shows data instantly
// instead of waiting for a new request every time.
export function EmployeesProvider({ children }) {
  const router = useRouter();
  const [employees, setEmployees] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try {
      const res = await fetch("/api/employees");
      if (res.status === 401) return router.push("/login"); // session expired or signed out elsewhere
      if (res.status === 403) return router.push("/change-password"); // must set a new password first
      if (!res.ok) throw new Error("bad response");
      setEmployees(await res.json());
      setLoaded(true);
      setError("");
    } catch {
      setError("Could not load employees. Check your connection and try again.");
    }
  }, [router]);

  useEffect(() => { reload(); }, [reload]);

  // Refresh in the background when the browser tab regains focus
  useEffect(() => {
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, [reload]);

  return (
    <EmployeesContext.Provider value={{ employees, loaded, error, reload }}>
      {children}
    </EmployeesContext.Provider>
  );
}

// Plain access to the shared list (no refresh)
export const useEmployeesCache = () => useContext(EmployeesContext);

// For pages: shows the cached list right away and quietly refreshes it in the background
export function useEmployees() {
  const ctx = useContext(EmployeesContext);
  const wasLoaded = useRef(ctx.loaded);
  useEffect(() => {
    if (wasLoaded.current) ctx.reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ctx;
}
