import { LayoutDashboard, Users, FileText, Settings } from "lucide-react";

// Sidebar menu.
// To add a new module (Leave, Attendance, Payroll...):
//   1. add one item below
//   2. create its page at app/(dashboard)/<name>/page.jsx
// The sidebar and the top bar title pick it up automatically.
export const NAV = [
  {
    section: "Overview",
    items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    section: "People",
    items: [{ label: "Employees", href: "/employees", icon: Users }],
  },
  {
    section: "Documents",
    items: [{ label: "Experience Letters", href: "/letters", icon: FileText }],
  },
  {
    section: "Account",
    items: [{ label: "Settings", href: "/settings", icon: Settings }],
  },
];

// Finds the menu item that matches the current URL
export function findNavItem(pathname) {
  const all = NAV.flatMap((g) => g.items);
  return all.find((i) => pathname === i.href || pathname.startsWith(i.href + "/"));
}
