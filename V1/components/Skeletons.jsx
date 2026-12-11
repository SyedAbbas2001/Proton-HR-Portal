import PageHeader from "./PageHeader";

// A grey shimmering block. Size it with w (width) and h (height).
export function Sk({ w = "100%", h = 14, r = 8, style }) {
  return <div className="skeleton" style={{ width: w, height: h, borderRadius: r, flex: "none", ...style }} />;
}

// Table card (toolbar + header + rows). Used by Employees and Letters.
function TableCardSkeleton({ rows = 8, columns = 5, withAction }) {
  return (
    <div className="card">
      <div className="toolbar">
        <Sk w={300} h={40} r={10} />
        <Sk w={150} h={40} r={10} />
        <Sk w={150} h={40} r={10} />
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              {Array.from({ length: columns }).map((_, i) => (
                <th key={i}><Sk w={70} h={10} /></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, r) => (
              <tr key={r}>
                <td>
                  <div className="cell-person">
                    <Sk w={36} h={36} r={999} />
                    <div style={{ display: "grid", gap: 6 }}><Sk w={130} /><Sk w={160} h={10} /></div>
                  </div>
                </td>
                {Array.from({ length: columns - 1 }).map((_, c) => (
                  <td key={c}>
                    {c === columns - 2 && withAction ? (
                      <div style={{ display: "flex", justifyContent: "flex-end" }}><Sk w={130} h={32} r={8} /></div>
                    ) : (
                      <div style={{ display: "grid", gap: 6 }}><Sk w={90 + ((r + c) % 3) * 20} /><Sk w={70} h={10} /></div>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function EmployeesPageSkeleton() {
  return (
    <>
      <PageHeader title="Employees" description="Loading your team..." />
      <TableCardSkeleton columns={6} />
    </>
  );
}

export function LettersPageSkeleton() {
  return (
    <>
      <PageHeader title="Letters" description="Loading employees..." />
      <TableCardSkeleton columns={5} withAction />
    </>
  );
}

export function DashboardPageSkeleton() {
  const statCard = (i) => (
    <div key={i} className="card stat-card">
      <div style={{ display: "grid", gap: 10 }}><Sk w={100} h={12} /><Sk w={60} h={30} /></div>
      <Sk w={42} h={42} r={12} />
    </div>
  );
  const listRow = (i) => (
    <div key={i} className="list-row">
      <Sk w={36} h={36} r={999} />
      <div className="grow" style={{ display: "grid", gap: 6 }}><Sk w={140} /><Sk w={200} h={10} /></div>
      <Sk w={64} h={22} r={999} />
    </div>
  );
  return (
    <>
      <PageHeader title="Dashboard" description="A quick look at your team." />
      <div className="stat-grid">{[0, 1, 2, 3].map(statCard)}</div>
      <div className="dash-grid">
        <div className="card">
          <div className="card-header"><div style={{ display: "grid", gap: 8 }}><Sk w={180} /><Sk w={120} h={10} /></div></div>
          <div className="card-body">
            {[0, 1, 2].map((i) => (
              <div key={i} className="bar-row"><Sk w={90} /><Sk h={8} r={999} /><Sk w={20} /></div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-header"><div style={{ display: "grid", gap: 8 }}><Sk w={120} /><Sk w={140} h={10} /></div></div>
          <div className="card-body" style={{ paddingTop: 8, paddingBottom: 8 }}>{[0, 1, 2, 3].map(listRow)}</div>
        </div>
      </div>
    </>
  );
}

export function ProfilePageSkeleton() {
  const infoCard = (i, items) => (
    <div key={i} className="card">
      <div className="card-header"><Sk w={120} /></div>
      <div className="card-body">
        <div className="info-grid">
          {Array.from({ length: items }).map((_, k) => (
            <div key={k} style={{ display: "grid", gap: 8 }}><Sk w={80} h={10} /><Sk w={150} /></div>
          ))}
        </div>
      </div>
    </div>
  );
  return (
    <>
      <PageHeader back={{ href: "/employees", label: "Back to employees" }} title="Employee profile" />
      <div className="card">
        <div className="card-body">
          <div className="profile-head">
            <Sk w={64} h={64} r={999} />
            <div className="grow" style={{ display: "grid", gap: 10 }}><Sk w={220} h={22} /><Sk w={160} h={12} /><Sk w={70} h={22} r={999} /></div>
            <Sk w={90} h={38} r={10} />
          </div>
        </div>
      </div>
      <div className="profile-grid">{[infoCard(0, 4), infoCard(1, 4), infoCard(2, 3)]}</div>
      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-header"><div style={{ display: "grid", gap: 8 }}><Sk w={110} /><Sk w={250} h={10} /></div><Sk w={140} h={32} r={8} /></div>
        <div className="card-body" style={{ paddingTop: 8, paddingBottom: 8 }}>
          {[0, 1].map((i) => (
            <div key={i} className="doc-row">
              <Sk w={40} h={40} r={10} />
              <div className="grow" style={{ display: "grid", gap: 6 }}><Sk w={180} /><Sk w={280} h={10} /></div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export function FormPageSkeleton({ title = "Employee", back = { href: "/employees", label: "Back to employees" } }) {
  const section = (i, fields) => (
    <div key={i} className="card">
      <div className="card-header"><div style={{ display: "grid", gap: 8 }}><Sk w={170} /><Sk w={240} h={10} /></div></div>
      <div className="card-body">
        <div className="form-grid">
          {Array.from({ length: fields }).map((_, k) => (
            <div key={k} style={{ display: "grid", gap: 8 }}><Sk w={90} h={12} /><Sk h={42} r={10} /></div>
          ))}
        </div>
      </div>
    </div>
  );
  return (
    <>
      <PageHeader back={back} title={title} />
      <div className="form-stack">{[section(0, 4), section(1, 3), section(2, 3)]}</div>
    </>
  );
}

export function SettingsPageSkeleton() {
  return (
    <>
      <PageHeader title="Settings" description="Your account and password." />
      <div className="profile-grid" style={{ marginTop: 0 }}>
        <div className="card">
          <div className="card-header"><Sk w={90} /></div>
          <div className="card-body" style={{ display: "grid", gap: 20 }}>
            <div className="profile-head">
              <Sk w={64} h={64} r={999} />
              <div style={{ display: "grid", gap: 8 }}><Sk w={160} h={18} /><Sk w={90} h={12} /></div>
            </div>
            <div className="info-grid">
              {[0, 1, 2].map((i) => (<div key={i} style={{ display: "grid", gap: 8 }}><Sk w={80} h={10} /><Sk w={150} /></div>))}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header"><div style={{ display: "grid", gap: 8 }}><Sk w={140} /><Sk w={260} h={10} /></div></div>
          <div className="card-body" style={{ display: "grid", gap: 16 }}>
            {[0, 1, 2].map((i) => (<div key={i} style={{ display: "grid", gap: 8 }}><Sk w={120} h={12} /><Sk h={42} r={10} /></div>))}
            <Sk w={150} h={40} r={10} />
          </div>
        </div>
      </div>
    </>
  );
}
