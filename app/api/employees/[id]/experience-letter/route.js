import { NextResponse } from "next/server";
import { getSessionUser, unauthorized } from "@/lib/session";
import { connectDB } from "@/lib/db";
import Employee from "@/models/Employee";
import { isValidId } from "@/lib/employee";
import { buildExperienceLetter } from "@/lib/letter";

const fail = (error, status) => NextResponse.json({ error }, { status });

// Body: { type: "current" | "left", lastWorkingDate?: "YYYY-MM-DD", markResigned?: boolean }
//  - "current": the employee still works here, service is counted up to today
//  - "left":    the letter uses the given last working date.
//               If markResigned is true we also save it on the employee.
export async function POST(req, { params }) {
  if (!(await getSessionUser())) return unauthorized(); // login + still-active check
  const { id } = await params;
  if (!isValidId(id)) return fail("Employee not found", 404);

  await connectDB();
  const emp = await Employee.findById(id);
  if (!emp) return fail("Employee not found", 404);

  const body = await req.json().catch(() => ({}));
  let lastWorkingDate = null;

  if (body.type === "left") {
    const date = new Date(body.lastWorkingDate);
    if (!body.lastWorkingDate || Number.isNaN(date.getTime())) {
      return fail("Please choose the last working date", 400);
    }
    if (date < new Date(emp.joiningDate)) {
      return fail("Last working date cannot be before the joining date", 400);
    }
    lastWorkingDate = date;

    if (body.markResigned) {
      emp.lastWorkingDate = date;
      emp.status = "resigned";
      await emp.save();
    }
  }

  const bytes = await buildExperienceLetter(emp, { lastWorkingDate });

  return new Response(bytes, {
    headers: { "Content-Type": "application/pdf", "Cache-Control": "no-store" },
  });
}
