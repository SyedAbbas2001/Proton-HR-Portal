"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Plus } from "lucide-react";
import { findNavItem } from "@/lib/nav";

export default function Topbar({ onMenu }) {
  const pathname = usePathname();
  const title = findNavItem(pathname)?.label || "Dashboard";

  // Those two pages already show their own "Add employee" button
  const showQuickAdd = pathname !== "/employees" && pathname !== "/employees/new";

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="icon-btn menu-toggle" onClick={onMenu} aria-label="Open menu">
          <Menu size={20} />
        </button>
        <span className="topbar-title">{title}</span>
      </div>
      {/* Quick action: one click away from every other page */}
      {showQuickAdd && (
        <Link href="/employees/new" className="btn btn-primary btn-sm">
          <Plus size={16} /> Add employee
        </Link>
      )}
    </header>
  );
}
