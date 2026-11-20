"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import StatusBadge from "@/components/StatusBadge";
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
              <Info label={emp.status === "resigned" ? "Total service" : "Service so far"}>{tenure}</Info>
              <Info label="Designation">{emp.designation}</Info>
              <Info label="Department">{emp.department}</Info>
              {emp.lastWorkingDate && <Info label="Last working date">{formatDate(emp.lastWorkingDate)}</Info>}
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
    </>
  );
}
