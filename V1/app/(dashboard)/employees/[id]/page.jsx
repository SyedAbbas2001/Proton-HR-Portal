"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Pencil, UserMinus, UserX, UserCheck, CalendarClock } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import StatusBadge from "@/components/StatusBadge";
import DocumentsCard from "@/components/DocumentsCard";
import ExitModal from "@/components/ExitModal";
import { useToast } from "@/components/Toast";
import { ProfilePageSkeleton } from "@/components/Skeletons";
import { useEmployeesCache } from "@/components/EmployeesProvider";
import { getDuration, formatDuration, formatDate } from "@/lib/duration";
import { initials } from "@/lib/utils";

function Info({ label, children }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children || "—"}</dd>
    </div>
  );
}

export default function EmployeeProfilePage() {
  const { id } = useParams();
  const router = useRouter();
  const cache = useEmployeesCache();
  const toast = useToast();
  const [exitType, setExitType] = useState(null); // "resigned" | "terminated" | null (dialog closed)

  // Start from the shared list if this employee is already in it (instant), then refresh
  const [emp, setEmp] = useState(() => cache.employees.find((e) => e._id === id) || null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(`/api/employees/${id}`);
    if (res.status === 401) return router.push("/login");
    if (!res.ok) return setError("Employee not found");
    setEmp(await res.json());
  }, [id, router]);
  useEffect(() => { load(); }, [load]);

  // After a status change: refresh this page and the shared list used by the other pages
  const refreshAll = () => { load(); cache.reload(); };

  async function reactivate() {
    const res = await fetch(`/api/employees/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "active" }),
    });
    if (!res.ok) return toast("Could not update the employee", "error");
    toast(`${emp.name} is active again`);
    refreshAll();
  }

  if (error) {
    return (
      <>
        <PageHeader back={{ href: "/employees", label: "Back to employees" }} title="Employee" />
        <div className="alert">{error}</div>
      </>
    );
  }
  if (!emp) return <ProfilePageSkeleton />;

  const ec = emp.emergencyContact || {};
  const tenure = formatDuration(getDuration(emp.joiningDate, emp.lastWorkingDate || new Date()));

  return (
    <>
      <PageHeader back={{ href: "/employees", label: "Back to employees" }} title="Employee profile" />

      <div className="card">
        <div className="card-body">
          <div className="profile-head">
            <div className="avatar avatar-lg">{initials(emp.name)}</div>
            <div className="grow">
              <h1>{emp.name}</h1>
              <div className="sub" style={{ marginTop: 4 }}>
                {[emp.designation, emp.department].filter(Boolean).join(" · ") || "No role set"}
              </div>
              <div style={{ marginTop: 10 }}><StatusBadge status={emp.status} /></div>
            </div>
            <div className="page-actions">
              {emp.status === "active" ? (
                <>
                  <button className="btn btn-secondary" onClick={() => setExitType("resigned")}>
                    <UserMinus size={16} /> Mark as resigned
                  </button>
                  <button className="btn btn-secondary" style={{ color: "var(--danger)" }} onClick={() => setExitType("terminated")}>
                    <UserX size={16} /> Mark as terminated
                  </button>
                </>
              ) : (
                <>
                  <button className="btn btn-secondary" onClick={() => setExitType(emp.status)}>
                    <CalendarClock size={16} /> Edit exit details
                  </button>
                  <button className="btn btn-secondary" onClick={reactivate}>
                    <UserCheck size={16} /> Mark as active
                  </button>
                </>
              )}
              <Link href={`/employees/${emp._id}/edit`} className="btn btn-secondary">
                <Pencil size={16} /> Edit
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="profile-grid">
        <div className="card">
          <div className="card-header"><h2>Employment</h2></div>
          <div className="card-body">
            <dl className="info-grid">
              <Info label="Date of joining">{formatDate(emp.joiningDate)}</Info>
              <Info label={emp.status === "active" ? "Service so far" : "Total service"}>{tenure}</Info>
              <Info label="Designation">{emp.designation}</Info>
              <Info label="Department">{emp.department}</Info>
              {emp.lastWorkingDate && <Info label={emp.status === "terminated" ? "Terminated on" : "Last working date"}>{formatDate(emp.lastWorkingDate)}</Info>}
            </dl>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h2>Contact</h2></div>
          <div className="card-body">
            <dl className="info-grid">
              <Info label="Phone">{emp.phone}</Info>
              <Info label="Email">{emp.email}</Info>
              <Info label="CNIC">{emp.cnic}</Info>
              <Info label="Address">{emp.address}</Info>
            </dl>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h2>Emergency contact</h2></div>
          <div className="card-body">
            <dl className="info-grid">
              <Info label="Name">{ec.name}</Info>
              <Info label="Relation">{ec.relation}</Info>
              <Info label="Phone">{ec.phone}</Info>
            </dl>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 20 }}>
        <DocumentsCard employeeId={emp._id} />
      </div>

      {exitType && <ExitModal employee={emp} initialType={exitType} onClose={() => setExitType(null)} onDone={refreshAll} />}
    </>
  );
}
