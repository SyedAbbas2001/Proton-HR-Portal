"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import Modal from "./Modal";
import { useToast } from "./Toast";
import { getDuration, formatDuration, formatDate } from "@/lib/duration";
import { toDateInput, todayInput, downloadBlob, fileSafe } from "@/lib/utils";

// Asks "is the employee still working, or have they left?" and then downloads the letter.
// The last working date is entered HERE, not in the add-employee form.
export default function LetterModal({ employee, onClose, onDone }) {
  const toast = useToast();

  const savedLastDay = employee.status === "resigned" ? toDateInput(employee.lastWorkingDate) : "";
  const [type, setType] = useState(savedLastDay ? "left" : "current");
  const [lastDay, setLastDay] = useState(savedLastDay);
  const [markResigned, setMarkResigned] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const joined = toDateInput(employee.joiningDate);
  // Only offer to save the date if it isn't already saved on the employee
  const canMarkResigned = type === "left" && lastDay && lastDay !== savedLastDay;

  async function generate() {
    setError("");
    if (type === "left" && !lastDay) return setError("Please choose the last working date");

    setBusy(true);
    const res = await fetch(`/api/employees/${employee._id}/experience-letter`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, lastWorkingDate: lastDay, markResigned: canMarkResigned && markResigned }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setBusy(false);
      return setError(data.error || "Could not generate the letter");
    }

    downloadBlob(await res.blob(), `${fileSafe(employee.name)}-experience-letter.pdf`);
    setBusy(false);
    toast("Experience letter downloaded");
    if (canMarkResigned && markResigned) onDone?.(); // employee changed, refresh the list
    onClose();
  }

  const service =
    type === "left" && lastDay && lastDay >= joined
      ? formatDuration(getDuration(employee.joiningDate, lastDay))
      : null;

  return (
    <Modal
      title="Generate experience letter"
      description={`${employee.name} · joined ${formatDate(employee.joiningDate)}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={generate} disabled={busy}>
            <Download size={16} /> {busy ? "Generating..." : "Download PDF"}
          </button>
        </>
      }
    >
      <label className={`radio-card ${type === "current" ? "selected" : ""}`}>
        <input type="radio" name="type" checked={type === "current"} onChange={() => setType("current")} />
        <div>
          <b>Currently working</b>
          <span>The letter says the employee is still employed. Service is counted up to today.</span>
        </div>
      </label>

      <label className={`radio-card ${type === "left" ? "selected" : ""}`}>
        <input type="radio" name="type" checked={type === "left"} onChange={() => setType("left")} />
        <div>
          <b>Has left the company</b>
          <span>The letter shows the joining date and the last working date.</span>
        </div>
      </label>

      {type === "left" && (
        <>
          <div>
            <label className="label">Last working date <span className="req">*</span></label>
            <input
              className="field"
              type="date"
              value={lastDay}
              min={joined}
              max={todayInput()}
              onChange={(e) => setLastDay(e.target.value)}
            />
          </div>

          {service && (
            <div className="callout">Total service: <b>{service}</b></div>
          )}

          {canMarkResigned && (
            <label className="check">
              <input type="checkbox" checked={markResigned} onChange={(e) => setMarkResigned(e.target.checked)} />
              <span>Also save this as {employee.name}&apos;s last working date and mark them as resigned</span>
            </label>
          )}
        </>
      )}

      {error && <div className="alert">{error}</div>}
    </Modal>
  );
}
