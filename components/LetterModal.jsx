"use client";
import { useEffect, useState } from "react";
import { Download, Eye } from "lucide-react";
import Modal from "./Modal";
import DocumentPreview from "./DocumentPreview";
import { useToast } from "./Toast";
import { getDuration, formatDuration, formatDate } from "@/lib/duration";
import { toDateInput, todayInput, downloadBlob, fileSafe } from "@/lib/utils";
import { SIGNATORY } from "@/lib/signatories";
import { unprintableChars } from "@/lib/pdfText";

const REASON_MAX = 1500;
const NOTE_MAX = 800;

// Creates a letter for one employee: an experience letter or a termination letter.
// Termination letters come in two kinds: general, or with a reason that HR writes here.
// "Preview" shows the PDF without changing anything; "Download PDF" saves it (and can record the exit).
export default function LetterModal({ employee, onClose, onDone }) {
  const toast = useToast();
  const joined = toDateInput(employee.joiningDate);
  const savedLastDay = employee.status !== "active" ? toDateInput(employee.lastWorkingDate) : "";
  const isActive = employee.status === "active";

  // what kind of letter
  const [kind, setKind] = useState(employee.status === "terminated" ? "termination" : "experience");

  // experience letter
  const [expType, setExpType] = useState(savedLastDay ? "left" : "current");
  const [lastDay, setLastDay] = useState(savedLastDay);
  const [markResigned, setMarkResigned] = useState(true);

  // termination letter
  const [variant, setVariant] = useState("general");
  const [effective, setEffective] = useState(employee.status === "terminated" && savedLastDay ? savedLastDay : todayInput());
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [markTerminated, setMarkTerminated] = useState(true);

  // letter details
  const [letterDate, setLetterDate] = useState(todayInput());

  const [busy, setBusy] = useState(null); // "preview" | "download" | null
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(null); // { url } while the viewer is open

  // free the temporary preview address when the viewer closes / the dialog goes away
  useEffect(() => () => preview && URL.revokeObjectURL(preview.url), [preview]);

  const termination = kind === "termination";
  // The status can only be changed once the effective date has come
  const effectiveReached = effective && effective <= todayInput();
  const canMarkResigned = kind === "experience" && expType === "left" && lastDay && isActive;
  const canMarkTerminated = termination && isActive && effectiveReached;

  const lost = unprintableChars(termination ? reason + note : "");
  const service = !termination && expType === "left" && lastDay && lastDay >= joined
    ? formatDuration(getDuration(employee.joiningDate, lastDay)) : null;

  function validate() {
    if (kind === "experience" && expType === "left" && !lastDay) return "Please choose the last working date";
    if (termination && !effective) return "Please choose the effective date of the termination";
    if (termination && variant === "reason" && !reason.trim()) return "Please write the reason for the termination";
    if (lost.length) return "Some characters can't be printed on the letter. Please write the text in English.";
    return "";
  }

  // Asks the server for the PDF. Returns the file, or null after showing an error.
  async function makePdf(isPreview) {
    const problem = validate();
    if (problem) { setError(problem); return null; }
    setError("");
    setBusy(isPreview ? "preview" : "download");

    const body = {
      kind, letterDate, preview: isPreview,
      ...(termination
        ? { variant, effectiveDate: effective, reason, note, markTerminated: canMarkTerminated && markTerminated }
        : { type: expType, lastWorkingDate: lastDay, markResigned: canMarkResigned && markResigned }),
    };
    const res = await fetch(`/api/employees/${employee._id}/letter`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setBusy(null);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not generate the letter");
      return null;
    }
    return res.blob();
  }

  async function showPreview() {
    const blob = await makePdf(true);
    if (blob) setPreview({ url: URL.createObjectURL(blob) });
  }

  async function download() {
    const blob = await makePdf(false);
    if (!blob) return;
    downloadBlob(blob, `${fileSafe(employee.name)}-${termination ? "termination" : "experience"}-letter.pdf`);

    const changed = (canMarkResigned && markResigned) || (canMarkTerminated && markTerminated);
    toast(
      `${termination ? "Termination" : "Experience"} letter downloaded` +
        (changed ? ` and ${employee.name} marked as ${termination ? "terminated" : "resigned"}` : "")
    );
    if (changed) onDone?.(); // the employee changed: refresh the lists
    onClose();
  }

  const kindLabel = termination ? "termination letter" : "experience letter";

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
        <div className="two-col">
          <label className={`radio-card ${kind === "experience" ? "selected" : ""}`}>
            <input type="radio" name="kind" checked={kind === "experience"} onChange={() => setKind("experience")} />
            <div><b>Experience letter</b><span>Confirms the employment and the role.</span></div>
          </label>
          <label className={`radio-card ${termination ? "selected" : ""}`}>
            <input type="radio" name="kind" checked={termination} onChange={() => setKind("termination")} />
            <div><b>Termination letter</b><span>Formal notice that the employment is ending.</span></div>
          </label>
        </div>

        {/* ---------- experience letter options ---------- */}
        {!termination && (
          <>
            <div className="two-col">
              <label className={`radio-card ${expType === "current" ? "selected" : ""}`}>
                <input type="radio" name="expType" checked={expType === "current"} onChange={() => setExpType("current")} />
                <div><b>Currently working</b><span>Says the employee is still employed.</span></div>
              </label>
              <label className={`radio-card ${expType === "left" ? "selected" : ""}`}>
                <input type="radio" name="expType" checked={expType === "left"} onChange={() => setExpType("left")} />
                <div><b>Has left the company</b><span>Shows the joining and last working dates.</span></div>
              </label>
            </div>

            {expType === "left" && (
              <>
                <div>
                  <label className="label">Last working date <span className="req">*</span></label>
                  <input className="field" type="date" value={lastDay} min={joined} max={todayInput()} onChange={(e) => setLastDay(e.target.value)} />
                </div>
                {service && <div className="callout">Total service: <b>{service}</b></div>}
                {canMarkResigned && (
                  <label className="check">
                    <input type="checkbox" checked={markResigned} onChange={(e) => setMarkResigned(e.target.checked)} />
                    <span>Also save this as {employee.name}&apos;s last working date and mark them as resigned</span>
                  </label>
                )}
              </>
            )}
          </>
        )}

        {/* ---------- termination letter options ---------- */}
        {termination && (
          <>
            <div className="two-col">
              <label className={`radio-card ${variant === "general" ? "selected" : ""}`}>
                <input type="radio" name="variant" checked={variant === "general"} onChange={() => setVariant("general")} />
                <div><b>General</b><span>Standard wording, no specific reason is given.</span></div>
              </label>
              <label className={`radio-card ${variant === "reason" ? "selected" : ""}`}>
                <input type="radio" name="variant" checked={variant === "reason"} onChange={() => setVariant("reason")} />
                <div><b>With a reason</b><span>You write the reason, it is printed on the letter.</span></div>
              </label>
            </div>

            <div>
              <label className="label">Effective date of termination <span className="req">*</span></label>
              <input className="field" type="date" value={effective} min={joined} onChange={(e) => setEffective(e.target.value)} />
              <div className="hint">Can be a future date. It is printed as &quot;effective ...&quot; on the letter.</div>
            </div>

            {variant === "reason" && (
              <div>
                <label className="label">Reason <span className="req">*</span></label>
                <textarea
                  className="field"
                  rows={5}
                  maxLength={REASON_MAX}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Write the reason for the termination here"
                />
                <div className="hint">Printed as written (leave a blank line to start a new paragraph). {reason.length}/{REASON_MAX}</div>
              </div>
            )}

            <div>
              <label className="label">Additional note (optional)</label>
              <textarea
                className="field"
                rows={3}
                maxLength={NOTE_MAX}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Anything else to add before the closing line"
              />
              <div className="hint">Added as an extra paragraph before the closing line. {note.length}/{NOTE_MAX}</div>
            </div>

            {isActive && (
              canMarkTerminated ? (
                <label className="check">
                  <input type="checkbox" checked={markTerminated} onChange={(e) => setMarkTerminated(e.target.checked)} />
                  <span>Also record this as {employee.name}&apos;s last working date and mark them as <b>terminated</b></span>
                </label>
              ) : (
                <div className="callout">The employee&apos;s status can be changed once the effective date has come (use <b>Mark as terminated</b> on the Employees page then).</div>
              )
            )}
          </>
        )}

        {/* ---------- letter details (both kinds) ---------- */}
        <div className="divider" />
        <div className="two-col">
          <div>
            <label className="label">Letter date</label>
            <input className="field" type="date" value={letterDate} onChange={(e) => setLetterDate(e.target.value)} />
          </div>
          <div className="hint" style={{ alignSelf: "end", paddingBottom: 10 }}>
            Signed by {SIGNATORY.name}, {SIGNATORY.designations[kind]}
          </div>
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
            title: `Preview: ${kindLabel}`,
            subtitle: employee.name,
            fileName: `${fileSafe(employee.name)}-${termination ? "termination" : "experience"}-letter.pdf`,
          }]}
          index={0}
          onIndex={() => {}}
          onClose={() => setPreview(null)}
        />
      )}
    </>
  );
}
