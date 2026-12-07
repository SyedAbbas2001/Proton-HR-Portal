"use client";
import { useEffect, useMemo, useState } from "react";
import { Search, FileText } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import StatusBadge from "@/components/StatusBadge";
import LetterModal from "@/components/LetterModal";
import Pagination from "@/components/Pagination";
import LoadError from "@/components/LoadError";
import { LettersPageSkeleton } from "@/components/Skeletons";
import { useEmployees } from "@/components/EmployeesProvider";
import { getDuration, formatDuration, formatDate } from "@/lib/duration";
import { initials } from "@/lib/utils";

const PAGE_SIZE = 10;

export default function LettersPage() {
  const { employees, loaded, error, reload } = useEmployees();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [letterFor, setLetterFor] = useState(null);

  useEffect(() => setPage(1), [search, status]);

  // Alphabetical, filtered by the search box and status
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees
      .filter((e) => {
        if (status !== "all" && e.status !== status) return false;
        if (!q) return true;
        return `${e.name} ${e.designation || ""} ${e.department || ""}`.toLowerCase().includes(q);
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [employees, search, status]);

  if (!loaded) return error ? <LoadError message={error} onRetry={reload} /> : <LettersPageSkeleton />;

  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <>
      <PageHeader
        title="Letters"
        description="Pick an employee and create an experience letter or a termination letter. Preview it, then download the PDF."
      />

      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input className="field" placeholder="Search name, designation, department..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="resigned">Resigned</option>
            <option value="terminated">Terminated</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="empty">
            <h3>{employees.length === 0 ? "No employees yet" : "No results"}</h3>
            {employees.length === 0 ? "Add an employee first, then come back to generate a letter." : "Try a different search or filter."}
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table" style={{ minWidth: 720 }}>
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Role</th>
                    <th>Joined</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((emp) => {
                    const tenure = formatDuration(getDuration(emp.joiningDate, emp.lastWorkingDate || new Date()));
                    return (
                      <tr key={emp._id}>
                        <td>
                          <div className="cell-person">
                            <div className="avatar">{initials(emp.name)}</div>
                            <div>
                              <b>{emp.name}</b>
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
                          <div className="sub">{emp.lastWorkingDate ? `Left ${formatDate(emp.lastWorkingDate)} · ${tenure}` : tenure}</div>
                        </td>
                        <td><StatusBadge status={emp.status} /></td>
                        <td>
                          <div className="row-actions">
                            <button className="btn btn-primary btn-sm" onClick={() => setLetterFor(emp)}>
                              <FileText size={14} /> Generate letter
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

      {letterFor && <LetterModal employee={letterFor} onClose={() => setLetterFor(null)} onDone={reload} />}
    </>
  );
}
