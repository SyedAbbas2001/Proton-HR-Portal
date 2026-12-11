"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus, Search, Download, MoreHorizontal, ChevronUp, ChevronDown,
  Eye, Pencil, UserCheck, UserMinus, UserX, CalendarClock, Trash2,
} from "lucide-react";
import PageHeader from "@/components/PageHeader";
import StatusBadge from "@/components/StatusBadge";
import ConfirmDialog from "@/components/ConfirmDialog";
import ExitModal from "@/components/ExitModal";
import Pagination from "@/components/Pagination";
import LoadError from "@/components/LoadError";
import { EmployeesPageSkeleton } from "@/components/Skeletons";
import { useToast } from "@/components/Toast";
import { useEmployees } from "@/components/EmployeesProvider";
import { getDuration, formatDuration, formatDate } from "@/lib/duration";
import { initials, toDateInput, downloadBlob } from "@/lib/utils";

const PAGE_SIZE = 10;

// Clickable table header that sorts by column `k`
function SortHead({ k, sort, onSort, children }) {
  const active = sort.key === k;
  return (
    <th className="sortable" onClick={() => onSort(k)}>
      <span className="sort">
        {children}
        {active && (sort.dir === "asc" ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
      </span>
    </th>
  );
}

export default function EmployeesPage() {
  const toast = useToast();
  const { employees, loaded, error, reload } = useEmployees();

  // table controls
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [dept, setDept] = useState("all");
  const [sort, setSort] = useState({ key: "createdAt", dir: "desc" });
  const [page, setPage] = useState(1);

  // dialogs / menus
  const [toDelete, setToDelete] = useState(null);
  const [exitFor, setExitFor] = useState(null); // { emp, type }: employee being resigned / terminated / edited
  const [deleting, setDeleting] = useState(false);
  const [menu, setMenu] = useState(null); // { emp, top, right }

  // Back to page 1 whenever the filters change
  useEffect(() => setPage(1), [search, status, dept]);

  // Close the row menu on any outside click, scroll or resize.
  // A scroll that started just before the menu opened (e.g. the page was still moving) is ignored.
  useEffect(() => {
    if (!menu) return;
    const openedAt = Date.now();
    const close = () => setMenu(null);
    const closeOnScroll = () => { if (Date.now() - openedAt > 250) setMenu(null); };
    window.addEventListener("click", close);
    window.addEventListener("scroll", closeOnScroll, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("scroll", closeOnScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [menu]);

  const departments = useMemo(
    () => [...new Set(employees.map((e) => e.department).filter(Boolean))].sort(),
    [employees]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = employees.filter((e) => {
      if (status !== "all" && e.status !== status) return false;
      if (dept !== "all" && e.department !== dept) return false;
      if (!q) return true;
      const text = `${e.name} ${e.email || ""} ${e.designation || ""} ${e.department || ""} ${e.phone || ""}`.toLowerCase();
      return text.includes(q);
    });

    const { key, dir } = sort;
    const factor = dir === "asc" ? 1 : -1;
    return list.sort((a, b) => {
      const isText = key === "name" || key === "department";
      const av = isText ? (a[key] || "").toLowerCase() : new Date(a[key] || 0).getTime();
      const bv = isText ? (b[key] || "").toLowerCase() : new Date(b[key] || 0).getTime();
      return av < bv ? -factor : av > bv ? factor : 0;
    });
  }, [employees, search, status, dept, sort]);

  if (!loaded) return error ? <LoadError message={error} onRetry={reload} /> : <EmployeesPageSkeleton />;

  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function toggleSort(key) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));
  }

  function openMenu(e, emp) {
    e.stopPropagation();
    if (menu?.emp._id === emp._id) return setMenu(null);
    const r = e.currentTarget.getBoundingClientRect();
    const right = window.innerWidth - r.right;
    // Not enough room below: open upwards, anchored to the button
    if (window.innerHeight - r.bottom < 270) setMenu({ emp, bottom: window.innerHeight - r.top + 4, right });
    else setMenu({ emp, top: r.bottom + 4, right });
  }

  async function reactivate(emp) {
    const res = await fetch(`/api/employees/${emp._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "active" }),
    });
    if (!res.ok) return toast("Could not update the employee", "error");
    toast(`${emp.name} is active again`);
    reload();
  }

  async function confirmDelete() {
    setDeleting(true);
    const res = await fetch(`/api/employees/${toDelete._id}`, { method: "DELETE" });
    setDeleting(false);
    if (!res.ok) return toast("Could not delete the employee", "error");
    toast(`${toDelete.name} deleted`);
    setToDelete(null);
    reload();
  }

  // Exports whatever is currently filtered/sorted
  function exportCsv() {
    const head = ["Name", "Designation", "Department", "Phone", "Email", "CNIC", "Address", "Joining date", "Last working date", "Status", "Emergency name", "Emergency relation", "Emergency phone"];
    const lines = filtered.map((e) => [
      e.name, e.designation, e.department, e.phone, e.email, e.cnic, e.address,
      toDateInput(e.joiningDate), toDateInput(e.lastWorkingDate), e.status,
      e.emergencyContact?.name, e.emergencyContact?.relation, e.emergencyContact?.phone,
    ]);
    const csv = [head, ...lines]
      .map((row) => row.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), "employees.csv");
  }

  return (
    <>
      <PageHeader
        title="Employees"
        description={`${employees.length} ${employees.length === 1 ? "person" : "people"} in team`}
        actions={
          <>
            <button className="btn btn-secondary" onClick={exportCsv} disabled={filtered.length === 0}>
              <Download size={16} /> Export CSV
            </button>
            <Link href="/employees/new" className="btn btn-primary"><Plus size={16} /> Add employee</Link>
          </>
        }
      />

      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input className="field" placeholder="Search name, email, phone..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="resigned">Resigned</option>
            <option value="terminated">Terminated</option>
          </select>
          <select className="select" value={dept} onChange={(e) => setDept(e.target.value)}>
            <option value="all">All departments</option>
            {departments.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="empty">
            <h3>{employees.length === 0 ? "No employees yet" : "No results"}</h3>
            {employees.length === 0 ? "Add your first employee to get started." : "Try a different search or filter."}
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <SortHead k="name" sort={sort} onSort={toggleSort}>Employee</SortHead>
                    <SortHead k="department" sort={sort} onSort={toggleSort}>Role</SortHead>
                    <SortHead k="joiningDate" sort={sort} onSort={toggleSort}>Joined</SortHead>
                    <th>Emergency contact</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((emp) => {
                    // Active: count up to today. Resigned: count up to the last working date
                    const tenure = formatDuration(getDuration(emp.joiningDate, emp.lastWorkingDate || new Date()));
                    const ec = emp.emergencyContact || {};
                    return (
                      <tr key={emp._id}>
                        <td>
                          <div className="cell-person">
                            <div className="avatar">{initials(emp.name)}</div>
                            <div>
                              <Link href={`/employees/${emp._id}`}>{emp.name}</Link>
                              <div className="sub">{emp.email || emp.phone || "—"}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div>{emp.designation || "—"}</div>
                          <div className="sub">{emp.department || "—"}</div>
                        </td>
                        <td>
                          <div>{formatDate(emp.joiningDate)}</div>
                          <div className="sub">{tenure}</div>
                        </td>
                        <td>
                          <div>{ec.phone || "—"}</div>
                          <div className="sub">{[ec.name, ec.relation].filter(Boolean).join(" · ")}</div>
                        </td>
                        <td><StatusBadge status={emp.status} /></td>
                        <td>
                          <div className="row-actions">
                            <Link href={`/employees/${emp._id}/edit`} className="btn btn-secondary btn-sm">
                              <Pencil size={14} /> Edit
                            </Link>
                            <button className="icon-btn" style={{ color: "var(--muted)" }} onClick={(e) => openMenu(e, emp)} aria-label="More actions">
                              <MoreHorizontal size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPage={setPage} />
          </>
        )}
      </div>

      {menu && (
        <div className="menu" style={{ top: menu.top, bottom: menu.bottom, right: menu.right }} onClick={(e) => e.stopPropagation()}>
          <Link href={`/employees/${menu.emp._id}`}><Eye size={16} /> View profile</Link>
          {menu.emp.status === "active" ? (
            <>
              <button onClick={() => { setExitFor({ emp: menu.emp, type: "resigned" }); setMenu(null); }}><UserMinus size={16} /> Mark as resigned</button>
              <button className="danger" onClick={() => { setExitFor({ emp: menu.emp, type: "terminated" }); setMenu(null); }}><UserX size={16} /> Mark as terminated</button>
            </>
          ) : (
            <>
              <button onClick={() => { setExitFor({ emp: menu.emp, type: menu.emp.status }); setMenu(null); }}><CalendarClock size={16} /> Edit exit details</button>
              <button onClick={() => { reactivate(menu.emp); setMenu(null); }}><UserCheck size={16} /> Mark as active</button>
            </>
          )}
          <hr />
          <button className="danger" onClick={() => { setToDelete(menu.emp); setMenu(null); }}><Trash2 size={16} /> Delete</button>
        </div>
      )}

      {exitFor && <ExitModal employee={exitFor.emp} initialType={exitFor.type} onClose={() => setExitFor(null)} onDone={reload} />}

      {toDelete && (
        <ConfirmDialog
          danger
          title="Delete employee?"
          message={`${toDelete.name} will be permanently removed. This cannot be undone.`}
          confirmLabel="Delete"
          loading={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  );
}
