"use client";
import { useState } from "react";
import Modal from "./Modal";
import { useToast } from "./Toast";
import { getDuration, formatDuration, formatDate } from "@/lib/duration";
import { toDateInput, todayInput } from "@/lib/utils";

// Records that an employee left: RESIGNED (left by choice) or TERMINATED (the company ended the employment).
// Also used later to change the saved date or switch between the two. No letter is involved:
// letters (including the termination letter, with or without a reason) are made on the Letters page.
//   initialType: "resigned" | "terminated"  (which option is pre-selected)
export default function ExitModal({ employee, initialType, onClose, onDone }) {
  const toast = useToast();
  const alreadyLeft = employee.status !== "active";

  const [type, setType] = useState(initialType || (alreadyLeft ? employee.status : "resigned"));
  const [lastDay, setLastDay] = useState(alreadyLeft ? toDateInput(employee.lastWorkingDate) : todayInput());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const joined = toDateInput(employee.joiningDate);
  const valid = lastDay && lastDay >= joined;
  const service = valid ? formatDuration(getDuration(employee.joiningDate, lastDay)) : null;
  const terminating = type === "terminated";

  async function save() {
    setError("");
    if (!lastDay) return setError("Please choose the last working date");

    setBusy(true);
    const res = await fetch(`/api/employees/${employee._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: type, lastWorkingDate: lastDay }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error || "Could not update the employee");

    toast(
      alreadyLeft
        ? `Exit details updated for ${employee.name}`
        : terminating ? `${employee.name} marked as terminated` : `${employee.name} marked as resigned`
    );
    onDone?.();
    onClose();
  }

  const title = alreadyLeft ? "Edit exit details" : terminating ? "Mark as terminated" : "Mark as resigned";
  const confirmLabel = busy ? "Saving..." : alreadyLeft ? "Save changes" : terminating ? "Mark as terminated" : "Mark as resigned";

  return (
    <Modal
      title={title}
      description={`${employee.name} · joined ${formatDate(employee.joiningDate)}`}
      width={500}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button className={`btn ${terminating ? "btn-danger" : "btn-primary"}`} onClick={save} disabled={busy}>{confirmLabel}</button>
        </>
      }
    >
      <label className={`radio-card ${type === "resigned" ? "selected" : ""}`}>
        <input type="radio" name="exit-type" checked={type === "resigned"} onChange={() => setType("resigned")} />
        <div>
          <b>Resignation</b>
          <span>The employee decided to leave.</span>
        </div>
      </label>
      <label className={`radio-card ${terminating ? "selected" : ""}`}>
        <input type="radio" name="exit-type" checked={terminating} onChange={() => setType("terminated")} />
        <div>
          <b>Termination</b>
          <span>The company ended the employment.</span>
        </div>
      </label>

      <div>
        <label className="label">{terminating ? "Termination effective / last working date" : "Last working date"} <span className="req">*</span></label>
        <input className="field" type="date" value={lastDay} min={joined} max={todayInput()} onChange={(e) => setLastDay(e.target.value)} />
      </div>

      {service && <div className="callout">Total service: <b>{service}</b></div>}

      <div className="callout">
        {alreadyLeft ? (
          <>Changing this does not create or change any letter.</>
        ) : (
          <>
            The employee will show as <b>{terminating ? "Terminated" : "Resigned"}</b>. You can undo this any time with <b>Mark as active</b>.
            {terminating && <> A <b>termination letter</b> (general, or with a reason you write) can be created from the <b>Letters</b> page.</>}
          </>
        )}
      </div>

      {error && <div className="alert">{error}</div>}
    </Modal>
  );
}
