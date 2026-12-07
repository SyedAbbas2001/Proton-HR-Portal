import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Employee from "@/models/Employee";
import { getSessionUser, unauthorized } from "@/lib/session";
import { isValidId, checkLastWorkingDate } from "@/lib/employee";
import { buildLetter } from "@/lib/letter";
import { SIGNATORY } from "@/lib/signatories";
import { unprintableChars } from "@/lib/pdfText";

const fail = (error, status = 400) => NextResponse.json({ error }, { status });

// Creates a letter as a PDF.
//
// Body (JSON):
//   kind            "experience" | "termination"
//   letterDate      "YYYY-MM-DD"   (optional, default today)
//   preview         true = just make the PDF, change nothing on the employee
// experience:  type "current" | "left",  lastWorkingDate,  markResigned
// termination: variant "general" | "reason",  effectiveDate,  reason,  note,  markTerminated
export async function POST(req, { params }) {
  if (!(await getSessionUser())) return unauthorized(); // login + still-active check
  const { id } = await params;
  if (!isValidId(id)) return fail("Employee not found", 404);

  await connectDB();
  const emp = await Employee.findById(id);
  if (!emp) return fail("Employee not found", 404);

  const body = await req.json().catch(() => ({}));
  const kind = body.kind === "termination" ? "termination" : "experience";
  const text = (v, max) => String(v ?? "").trim().slice(0, max);

  // ---- who signs: always the same person (see lib/signatories.js); the job title depends on the letter ----
  const signatory = { id: SIGNATORY.id, name: SIGNATORY.name, designation: SIGNATORY.designations[kind] };

  // ---- letter date ----
  let letterDate;
  if (body.letterDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.letterDate) || Number.isNaN(new Date(body.letterDate).getTime())) return fail("The letter date is not valid");
    letterDate = body.letterDate;
  }

  const opts = { kind, letterDate, signatory };
  let markStatus = null; // { status, date } to save after the letter is made

  if (kind === "experience") {
    if (body.type === "left") {
      const problem = checkLastWorkingDate(body.lastWorkingDate, emp.joiningDate);
      if (problem) return fail(problem);
      opts.lastWorkingDate = new Date(body.lastWorkingDate);
      if (body.markResigned && emp.status === "active") markStatus = { status: "resigned", date: opts.lastWorkingDate };
    }
  } else {
    if (!body.effectiveDate || Number.isNaN(new Date(body.effectiveDate).getTime())) return fail("Please choose the effective date of the termination");
    if (new Date(body.effectiveDate) < new Date(emp.joiningDate)) return fail("The effective date cannot be before the joining date");
    opts.variant = body.variant === "reason" ? "reason" : "general";
    opts.effectiveDate = body.effectiveDate;
    opts.reason = text(body.reason, 1500);
    opts.note = text(body.note, 800);

    if (opts.variant === "reason" && !opts.reason) return fail("Please write the reason for the termination");

    // The letter fonts can't print Urdu/Arabic. Say so instead of silently dropping letters.
    const lost = unprintableChars(`${opts.reason}${opts.note}`);
    if (lost.length) return fail(`These characters can't be printed on the letter: ${lost.slice(0, 8).join(" ")}  Please write the text in English.`);

    if (body.markTerminated && emp.status === "active") {
      const problem = checkLastWorkingDate(body.effectiveDate, emp.joiningDate);
      if (problem) return fail("To mark the employee as terminated, the effective date must be today or earlier");
      markStatus = { status: "terminated", date: new Date(body.effectiveDate) };
    }
  }

  const bytes = await buildLetter(emp, opts);

  // Only after the PDF was made successfully, and never for a preview
  if (markStatus && !body.preview) {
    emp.status = markStatus.status;
    emp.lastWorkingDate = markStatus.date;
    await emp.save();
  }

  return new Response(bytes, {
    headers: { "Content-Type": "application/pdf", "Cache-Control": "no-store" },
  });
}
