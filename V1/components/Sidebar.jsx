"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRouter } from "nextjs-toploader/app"; // same as next/navigation, but also shows the top progress bar
import { LogOut } from "lucide-react";
import { NAV } from "@/lib/nav";
import useAccount from "./useAccount";
import { initials } from "@/lib/utils";

export default function Sidebar({ open, onClose }) {
  const pathname = usePathname();
  const router = useRouter();
  const account = useAccount();

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const isActive = (href) => pathname === href || pathname.startsWith(href + "/");

  return (
    <>
      {open && <div className="sidebar-overlay" onClick={onClose} />}
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sidebar-brand" style={{ display:"block"}}>
          <div style={{ display:"flex", alignItems:"center", gap: 10}}>
           <div className="brand-mark">P</div>
           <img src="https://proton-effect-website.vercel.app/assets/images/ProtonEffect%20logo.png" alt="Logo" style={{ width: 120, height: 35 }} />
          </div>
         
          <br/>
          <div>
            <div className="brand-sub">HR Portal</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV.map((group) => (
            <div key={group.section}>
              <div className="nav-section">{group.section}</div>
              {group.items.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} className={`nav-link ${isActive(href) ? "active" : ""}`}>
                  <Icon size={18} /> {label}
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className="avatar">{account ? initials(account.name) : "··"}</div>
          <div className="sidebar-user-info">
            <b>{account?.name || "Loading..."}</b>
            <span>{account ? (account.role === "admin" ? "Administrator" : "HR") : " "}</span>
          </div>
          <button className="icon-btn" onClick={logout} title="Log out" aria-label="Log out">
            <LogOut size={18} />
          </button>
        </div>
      </aside>
    </>
  );
}
