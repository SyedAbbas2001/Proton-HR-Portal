import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Employee from "@/models/Employee";
import { getSessionUser, unauthorized } from "@/lib/session";
import { isValidId, checkLastWorkingDate } from "@/lib/employee";
import { getLetterType, cleanValues } from "@/lib/letterTypes";
import { renderLetter } from "@/lib/letter";
import { SIGNATORY, designationFor } from "@/lib/signatories";
import { toPdfText, unprintableChars } from "@/lib/pdfText";

const fail = (error, status = 400) => NextResponse.json({ error }, { status });

// Creates a letter as a PDF.
// Body (JSON):
//   type         the letter type id (see lib/letterTypes.js), e.g. "experience", "warning"
//   values       what HR filled in: an object with the fields of that letter type
//   letterDate   "YYYY-MM-DD" (optional, default today)
//   preview      true = just make the PDF, change nothing on the employee
//   applyStatus  true = also change the employee's status, if this letter offers that (resigned / terminated)
export async function POST(req, { params }) {
  if (!(await getSessionUser())) return unauthorized(); // login + still-active check
  const { id } = await params;
  if (!isValidId(id)) return fail("Employee not found", 404);

  await connectDB();
  const emp = await Employee.findById(id);
  if (!emp) return fail("Employee not found", 404);

  const body = await req.json().catch(() => ({}));
  const def = getLetterType(body.type);
  if (!def) return fail("Unknown letter type");

  // "today" with a little room, so a date typed as "today" in Pakistan is accepted by a server in another timezone
  const today = new Date(Date.now() + 36 * 60 * 60 * 1000).toISOString().slice(0, 10);

  // check and clean what HR filled in
  const { values, error } = cleanValues(def, body.values, emp, today);
  if (error) return fail(error);

  // The letter fonts can't print Urdu/Arabic. Say so instead of silently dropping letters.
  const typed = def.fields.filter((f) => f.type === "text" || f.type === "textarea").map((f) => values[f.key]).join("");
  const lost = unprintableChars(typed);
  if (lost.length) return fail(`These characters can't be printed on the letter: ${lost.slice(0, 8).join(" ")}  Please write the text in English.`);

  let letterDate;
  if (body.letterDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.letterDate) || Number.isNaN(new Date(body.letterDate).getTime())) return fail("The letter date is not valid");
    letterDate = body.letterDate;
  }

  // Some letters can also record that the employee left (experience "has left", termination)
  const offer = def.statusOffer?.(values, emp, today);
  let markStatus = null;
  if (body.applyStatus && offer?.status) {
    const problem = checkLastWorkingDate(offer.date, emp.joiningDate);
    if (problem) return fail(problem);
    markStatus = offer;
  }

  const company = toPdfText(process.env.COMPANY_NAME || "Proton Effect Business Solutions");
  const spec = def.build({ emp, v: values, company });
  spec.date = letterDate;
  spec.signatory = { id: SIGNATORY.id, name: SIGNATORY.name, designation: designationFor(def.id) };

  const bytes = await renderLetter(spec);

  // Only after the PDF was made successfully, and never for a preview
  if (markStatus && !body.preview) {
    emp.status = markStatus.status;
    emp.lastWorkingDate = new Date(markStatus.date);
    await emp.save();
  }

  return new Response(bytes, {
    headers: { "Content-Type": "application/pdf", "Cache-Control": "no-store" },
  });
}
