"use client";
import { useState } from "react";
import { useRouter } from "nextjs-toploader/app"; // same as next/navigation, but also shows the top progress bar
import { useToast } from "./Toast";
import { useEmployeesCache } from "./EmployeesProvider";
import DocumentPicker from "./DocumentPicker";
import { toDateInput } from "@/lib/utils";
import { uploadDocuments } from "@/lib/uploadDocuments";

const blank = {
  name: "", email: "", phone: "", cnic: "", address: "",
  designation: "", department: "", joiningDate: "",
  emergencyContact: { name: "", relation: "", phone: "" },
};

// When editing: turn the DB record into form shape (null becomes "")
function fromEmployee(emp) {
  if (!emp) return blank;
  const form = { ...blank, emergencyContact: { ...blank.emergencyContact, ...(emp.emergencyContact || {}) } };
  for (const key of Object.keys(blank)) {
    if (key !== "emergencyContact") form[key] = emp[key] ?? "";
  }
  form.joiningDate = toDateInput(emp.joiningDate);
  return form;
}

function Field({ label, required, hint, full, children }) {
  return (
    <div className={full ? "full" : ""}>
      <label className="label">
        {label} {required && <span className="req">*</span>}
      </label>
      {children}
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}

function Section({ title, description, children }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
      </div>
      <div className="card-body">
        <div className="form-grid">{children}</div>
      </div>
    </div>
  );
}

// If an employee is passed in this is EDIT mode, otherwise ADD mode
export default function EmployeeForm({ employee }) {
  const router = useRouter();
  const toast = useToast();
  const { reload } = useEmployeesCache();
  const isEdit = Boolean(employee?._id);

  const [form, setForm] = useState(() => fromEmployee(employee));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [docs, setDocs] = useState([]);       // documents picked on this form (add mode only)
  const [progress, setProgress] = useState(""); // "Uploading documents 2 of 3..."

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  // emergencyContact is a nested object, so it needs its own handler
  const setEC = (key) => (e) =>
    setForm((f) => ({ ...f, emergencyContact: { ...f.emergencyContact, [key]: e.target.value } }));

  async function submit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);

    const res = await fetch(isEdit ? `/api/employees/${employee._id}` : "/api/employees", {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      setSaving(false);
      return setError(data.error || "Something went wrong, please try again");
    }

    // ADD mode: the employee exists now, so upload the picked documents (one by one)
    let failedDocs = [];
    if (!isEdit && docs.length) {
      const result = await uploadDocuments(data._id, docs, (done, total) =>
        setProgress(`Uploading documents ${Math.min(done + 1, total)} of ${total}...`)
      );
      failedDocs = result.failed;
    }
    setSaving(false);
    setProgress("");

    await reload(); // refresh the shared list so every page shows the change

    if (failedDocs.length) {
      toast(`${form.name} added, but ${failedDocs.length} document${failedDocs.length === 1 ? "" : "s"} could not be uploaded. Add them from the profile.`, "error");
      return router.push(`/employees/${data._id}`);
    }
    toast(isEdit ? "Changes saved" : docs.length ? `${form.name} added with ${docs.length} document${docs.length === 1 ? "" : "s"}` : `${form.name} added`);
    router.push(isEdit ? `/employees/${employee._id}` : "/employees");
  }

  return (
    <form onSubmit={submit} className="form-stack">
      <Section title="Personal information" description="Basic details and how to reach the employee.">
        <Field label="Full name" required>
          <input className="field" value={form.name} onChange={set("name")} required />
        </Field>
        <Field label="Phone">
          <input className="field" value={form.phone} onChange={set("phone")} />
        </Field>
        <Field label="Email">
          <input className="field" type="email" value={form.email} onChange={set("email")} />
        </Field>
        <Field label="CNIC">
          <input className="field" value={form.cnic} onChange={set("cnic")} />
        </Field>
        <Field label="Address" full>
          <input className="field" value={form.address} onChange={set("address")} />
        </Field>
      </Section>

      <Section title="Job details" description="Used on the experience letter.">
        <Field label="Designation">
          <input className="field" value={form.designation} onChange={set("designation")} />
        </Field>
        <Field label="Department">
          <input className="field" value={form.department} onChange={set("department")} />
        </Field>
        <Field label="Date of joining" required hint="The experience letter is calculated from this date.">
          <input className="field" type="date" value={form.joiningDate} onChange={set("joiningDate")} required />
        </Field>
      </Section>

      <Section title="Emergency contact" description="Who to call in an emergency.">
        <Field label="Contact name">
          <input className="field" value={form.emergencyContact.name} onChange={setEC("name")} />
        </Field>
        <Field label="Relation">
          <input className="field" value={form.emergencyContact.relation} onChange={setEC("relation")} />
        </Field>
        <Field label="Emergency phone">
          <input className="field" value={form.emergencyContact.phone} onChange={setEC("phone")} />
        </Field>
      </Section>

      {!isEdit && (
        <div className="card">
          <div className="card-header">
            <div>
              <h2>Documents</h2>
              <p>CNIC, degrees, forms: add as many as you need. You can also add more later from the employee&apos;s profile.</p>
            </div>
          </div>
          <div className="card-body">
            <DocumentPicker items={docs} onChange={setDocs} disabled={saving} />
          </div>
        </div>
      )}

      {error && <div className="alert">{error}</div>}

      <div className="form-actions">
        <button className="btn btn-primary" disabled={saving}>
          {saving ? progress || "Saving..." : isEdit ? "Save changes" : "Add employee"}
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => router.back()}>
          Cancel
        </button>
      </div>
    </form>
  );
}
