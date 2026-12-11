"use client";
import { useMemo } from "react";
import Link from "next/link";
import { Users, UserCheck, UserMinus, UserPlus, Cake } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import StatusBadge from "@/components/StatusBadge";
import LoadError from "@/components/LoadError";
import { DashboardPageSkeleton } from "@/components/Skeletons";
import { useEmployees } from "@/components/EmployeesProvider";
import { formatDate } from "@/lib/duration";
import { initials } from "@/lib/utils";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function StatCard({ label, value, sub, icon: Icon, chip }) {
  return (
    <div className="card stat-card">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {sub && <div className="stat-sub">{sub}</div>}
      </div>
      <div className={`stat-chip ${chip}`}><Icon size={20} /></div>
    </div>
  );
}

export default function DashboardPage() {
  const { employees, loaded, error, reload } = useEmployees();

  const stats = useMemo(() => {
    const now = new Date();
    const active = employees.filter((e) => e.status === "active");
    const resigned = employees.filter((e) => e.status === "resigned").length;
    const terminated = employees.filter((e) => e.status === "terminated").length;

    const joinedThisMonth = employees.filter((e) => {
      const d = new Date(e.joiningDate);
      return d.getUTCFullYear() === now.getUTCFullYear() && d.getUTCMonth() === now.getUTCMonth();
    }).length;

    // Active headcount per department, biggest first
    const counts = {};
    active.forEach((e) => {
      const dept = e.department || "Unassigned";
      counts[dept] = (counts[dept] || 0) + 1;
    });
    const departments = Object.entries(counts).sort((a, b) => b[1] - a[1]);

    const recent = [...employees]
      .sort((a, b) => new Date(b.joiningDate) - new Date(a.joiningDate))
      .slice(0, 5);

    // Active employees whose joining month is this month (and who joined in an earlier year)
    const anniversaries = active
      .map((e) => ({ e, d: new Date(e.joiningDate) }))
      .filter(({ d }) => d.getUTCMonth() === now.getUTCMonth() && d.getUTCFullYear() < now.getUTCFullYear())
      .map(({ e, d }) => ({ e, years: now.getUTCFullYear() - d.getUTCFullYear(), day: d.getUTCDate() }))
      .sort((a, b) => a.day - b.day);

    return { total: employees.length, active: active.length, resigned, terminated, joinedThisMonth, departments, recent, anniversaries, month: MONTHS[now.getUTCMonth()] };
  }, [employees]);

  const maxDept = stats.departments[0]?.[1] || 1;

  if (!loaded) return error ? <LoadError message={error} onRetry={reload} /> : <DashboardPageSkeleton />;

  return (
    <>
      <PageHeader title="Dashboard" description="A quick look at team." />

      <div className="stat-grid">
        <StatCard label="Total employees" value={stats.total} icon={Users} chip="chip-navy" />
        <StatCard label="Active" value={stats.active} icon={UserCheck} chip="chip-green" />
        <StatCard label="Left the company" value={stats.resigned + stats.terminated} sub={`${stats.resigned} resigned · ${stats.terminated} terminated`} icon={UserMinus} chip="chip-gray" />
        <StatCard label="Joined this month" value={stats.joinedThisMonth} icon={UserPlus} chip="chip-brand" />
      </div>

      <div className="dash-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h2>Headcount by department</h2>
              <p>Active employees only</p>
            </div>
          </div>
          <div className="card-body">
            {stats.departments.length === 0 ? (
              <div className="empty" style={{ padding: 24 }}>No data yet.</div>
            ) : (
              stats.departments.map(([dept, count]) => (
                <div key={dept} className="bar-row">
                  <span>{dept}</span>
                  <div className="bar-track"><div className="bar-fill" style={{ width: `${(count / maxDept) * 100}%` }} /></div>
                  <b>{count}</b>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2>Recent hires</h2>
              <p>Latest joining dates</p>
            </div>
            <Link href="/employees" className="btn btn-secondary btn-sm">View all</Link>
          </div>
          <div className="card-body" style={{ paddingTop: 8, paddingBottom: 8 }}>
            {stats.recent.length === 0 ? (
              <div className="empty" style={{ padding: 24 }}>No employees yet.</div>
            ) : (
              stats.recent.map((e) => (
                <div key={e._id} className="list-row">
                  <div className="avatar">{initials(e.name)}</div>
                  <div className="grow">
                    <Link href={`/employees/${e._id}`}><b>{e.name}</b></Link>
                    <span className="sub">{e.designation || "—"} · joined {formatDate(e.joiningDate)}</span>
                  </div>
                  <StatusBadge status={e.status} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-header">
          <div>
            <h2>Work anniversaries in {stats.month}</h2>
            <p>Active employees completing another year</p>
          </div>
          <Cake size={20} color="var(--brand)" />
        </div>
        <div className="card-body" style={{ paddingTop: 8, paddingBottom: 8 }}>
          {stats.anniversaries.length === 0 ? (
            <div className="empty" style={{ padding: 24 }}>No anniversaries this month.</div>
          ) : (
            stats.anniversaries.map(({ e, years, day }) => (
              <div key={e._id} className="list-row">
                <div className="avatar">{initials(e.name)}</div>
                <div className="grow">
                  <Link href={`/employees/${e._id}`}><b>{e.name}</b></Link>
                  <span className="sub">{e.designation || "—"}</span>
                </div>
                <span className="sub">{day} {stats.month} · {years} {years === 1 ? "year" : "years"}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
