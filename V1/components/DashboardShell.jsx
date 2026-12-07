"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { ToastProvider } from "./Toast";
import { EmployeesProvider } from "./EmployeesProvider";

// Sidebar + top bar + page content. Every page inside app/(dashboard)/ is rendered in here.
export default function DashboardShell({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  // Close the mobile menu after navigating
  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <ToastProvider>
      <EmployeesProvider>
        <div className="app">
          <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
          <div className="main">
            <Topbar onMenu={() => setMenuOpen(true)} />
            <main className="content">{children}</main>
          </div>
        </div>
      </EmployeesProvider>
    </ToastProvider>
  );
}
