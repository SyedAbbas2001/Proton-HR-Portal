"use client";
import { useEffect, useState } from "react";
import { Download, Eye } from "lucide-react";
import Modal from "./Modal";
import DocumentPreview from "./DocumentPreview";
import { useToast } from "./Toast";
import { formatDate } from "@/lib/duration";
import { toDateInput, todayInput, downloadBlob, fileSafe } from "@/lib/utils";
import { SIGNATORY, designationFor } from "@/lib/signatories";
import { unprintableChars } from "@/lib/pdfText";
import { LETTER_TYPES, LETTER_GROUPS, getLetterType, defaultValues, cleanValues, visibleFields } from "@/lib/letterTypes";

// One input of the form. What fields a letter has is defined in lib/letterTypes.js.
function Field({ f, value, onChange, employee, today }) {
  if (f.type === "checkbox") {
    return (
      <label className="check">
        <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
        <span>{f.label}</span>
      </label>
    );
  }

  if (f.type === "choice") {
    return (
      <div>
        <label className="label">{f.label}</label>
        <div className="two-col">
          {f.options.map((o) => (
            <label key={o.value} className={`radio-card ${value === o.value ? "selected" : ""}`}>
              <input type="radio" name={f.key} checked={value === o.value} onChange={() => onChange(o.value)} />
              <div><b>{o.label}</b><span>{o.hint}</span></div>
            </label>
          ))}
        </div>
      </div>
    );
  }

  let input;
  if (f.type === "select") {
    input = (
      <select className="select" value={value} onChange={(e) => onChange(e.target.value)}>
        {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  } else if (f.type === "textarea") {
    input = <textarea className="field" rows={f.rows || 4} maxLength={f.maxLength} value={value} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />;
  } else if (f.type === "date") {
    input = (
      <input
        className="field" type="date" value={value} onChange={(e) => onChange(e.target.value)}
        min={f.dateMin === "joining" ? toDateInput(employee.joiningDate) : undefined}
        max={f.dateMax === "today" ? today : undefined}
      />
    );
  } else if (f.type === "money") {
    input = (
      <input
        className="field" inputMode="numeric" placeholder="e.g. 90,000"
        value={value ? Number(value).toLocaleString("en-US") : ""}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 9))}
      />
    );
  } else {
    input = <input className="field" value={value} maxLength={f.maxLength} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />;
  }

  return (
    <div>
      <label className="label">{f.label} {f.required && <span className="req">*</span>}</label>
      {input}
      {(f.hint || f.type === "textarea") && (
        <div className="hint">{f.hint}{f.type === "textarea" && f.maxLength ? ` ${value.length}/${f.maxLength}` : ""}</div>
      )}
    </div>
  );
}

// Creates a letter for one employee. Pick the type, fill in the few fields it needs,
// then Preview (changes nothing) or Download PDF.
export default function LetterModal({ employee, onClose, onDone }) {
  const toast = useToast();
  const today = todayInput();

  const [typeId, setTypeId] = useState(employee.status === "terminated" ? "termination" : "experience");
  const [valuesByType, setValuesByType] = useState({}); // what was typed, kept per letter type
  const [letterDate, setLetterDate] = useState(today);
  const [applyStatus, setApplyStatus] = useState(true);
  const [busy, setBusy] = useState(null); // "preview" | "download" | null
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(null); // { url } while the viewer is open

  // free the temporary preview address when the viewer closes / the dialog goes away
  useEffect(() => () => preview && URL.revokeObjectURL(preview.url), [preview]);

  const def = getLetterType(typeId);
  const values = valuesByType[typeId] || defaultValues(def, employee, today);
  const setValue = (key, val) =>
    setValuesByType((prev) => ({ ...prev, [typeId]: { ...(prev[typeId] || defaultValues(def, employee, today)), [key]: val } }));

  const fields = visibleFields(def, values, employee);
  const callout = def.callout?.(values, employee);
  const offer = def.statusOffer?.(values, employee, today); // { status, date, label } | { note } | null
  const typed = def.fields.filter((f) => f.type === "text" || f.type === "textarea").map((f) => values[f.key] || "").join("");
  const lost = unprintableChars(typed);
  const hasLeft = employee.status !== "active";

  // Asks the server for the PDF. Returns the file, or null after showing an error.
  async function makePdf(isPreview) {
    const { error: problem } = cleanValues(def, values, employee, today);
    if (problem) { setError(problem); return null; }
    if (lost.length) { setError("Some characters can't be printed on the letter. Please write the text in English."); return null; }
    setError("");
    setBusy(isPreview ? "preview" : "download");

    const res = await fetch(`/api/employees/${employee._id}/letter`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: typeId, values, letterDate, preview: isPreview, applyStatus: Boolean(offer?.status && applyStatus) }),
    });
    setBusy(null);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not generate the letter");
      return null;
    }
    return res.blob();
  }

  const fileName = `${fileSafe(employee.name)}-${typeId.replace(/_/g, "-")}-letter.pdf`;

  async function showPreview() {
    const blob = await makePdf(true);
    if (blob) setPreview({ url: URL.createObjectURL(blob) });
  }

  async function download() {
    const blob = await makePdf(false);
    if (!blob) return;
    downloadBlob(blob, fileName);

    const changed = Boolean(offer?.status && applyStatus);
    toast(`${def.label} downloaded` + (changed ? ` and ${employee.name} marked as ${offer.status}` : ""));
    if (changed) onDone?.(); // the employee changed: refresh the lists
    onClose();
  }

  return (
    <>
      <Modal
        title="Generate letter"
        description={`${employee.name} · joined ${formatDate(employee.joiningDate)}`}
        width={660}
        onClose={() => { if (!preview && !busy) onClose(); }}
        footer={
          <>
            <button className="btn btn-secondary" onClick={onClose} disabled={Boolean(busy)}>Cancel</button>
            <button className="btn btn-secondary" onClick={showPreview} disabled={Boolean(busy)}>
              <Eye size={16} /> {busy === "preview" ? "Preparing..." : "Preview"}
            </button>
            <button className="btn btn-primary" onClick={download} disabled={Boolean(busy)}>
              <Download size={16} /> {busy === "download" ? "Generating..." : "Download PDF"}
            </button>
          </>
        }
      >
        {/* ---------- which letter ---------- */}
        <div>
          <label className="label">Letter type</label>
          <select className="select" value={typeId} onChange={(e) => { setTypeId(e.target.value); setError(""); }}>
            {LETTER_GROUPS.map((g) => (
              <optgroup key={g} label={g}>
                {LETTER_TYPES.filter((t) => t.group === g).map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </optgroup>
            ))}
          </select>
          <div className="hint">{def.description}</div>
        </div>

        {def.needsActive && hasLeft && (
          <div className="callout warn">
            {employee.name} is marked as {employee.status}. This letter describes the employment as ongoing, so it is usually not suitable.
          </div>
        )}

        {/* ---------- the fields of this letter ---------- */}
        {fields.map((f) => (
          <Field key={f.key} f={f} value={values[f.key]} onChange={(val) => setValue(f.key, val)} employee={employee} today={today} />
        ))}

        {callout && <div className="callout">{callout}</div>}

        {offer?.status && (
          <label className="check">
            <input type="checkbox" checked={applyStatus} onChange={(e) => setApplyStatus(e.target.checked)} />
            <span>{offer.label}</span>
          </label>
        )}
        {offer?.note && <div className="callout">{offer.note}</div>}

        {/* ---------- letter details (all letters) ---------- */}
        <div className="divider" />
        <div className="two-col">
          <div>
            <label className="label">Letter date</label>
            <input className="field" type="date" value={letterDate} onChange={(e) => setLetterDate(e.target.value)} />
          </div>
          {/* <div className="hint" style={{ alignSelf: "end", paddingBottom: 10 }}>
            Signed by {SIGNATORY.name}, {designationFor(typeId)}
          </div> */}
        </div>

        {lost.length > 0 && (
          <div className="alert">
            These characters can&apos;t be printed on the letter: <b>{lost.slice(0, 8).join(" ")}</b>. The letter fonts support English only, please write this text in English.
          </div>
        )}
        {error && <div className="alert">{error}</div>}
      </Modal>

      {preview && (
        <DocumentPreview
          items={[{
            key: "letter-preview",
            src: preview.url,
            mimeType: "application/pdf",
            title: `Preview: ${def.label}`,
            subtitle: employee.name,
            fileName,
          }]}
          index={0}
          onIndex={() => {}}
          onClose={() => setPreview(null)}
        />
      )}
    </>
  );
}
