import { NextResponse } from "next/server";
import { getSessionUser, unauthorized } from "@/lib/session";
import { connectDB } from "@/lib/db";
import Employee from "@/models/Employee";
import EmployeeDocument from "@/models/EmployeeDocument";
import { cleanEmployee, checkJoiningDate, checkLastWorkingDate, isValidId } from "@/lib/employee";

const notFound = () => NextResponse.json({ error: "Employee not found" }, { status: 404 });

// In Next.js 15, params is a Promise, so we await it
export async function GET(req, { params }) {
  if (!(await getSessionUser())) return unauthorized(); // login + still-active check
  const { id } = await params;
  if (!isValidId(id)) return notFound();
  await connectDB();
  const emp = await Employee.findById(id);
  return emp ? NextResponse.json(emp) : notFound();
}

// Edit an employee (personal, job and emergency contact details)
export async function PUT(req, { params }) {
  if (!(await getSessionUser())) return unauthorized(); // login + still-active check
  try {
    const { id } = await params;
    if (!isValidId(id)) return notFound();
    await connectDB();

    const emp = await Employee.findById(id);
    if (!emp) return notFound();

    const data = cleanEmployee(await req.json());
    const dateError = checkJoiningDate(data);
    if (dateError) return NextResponse.json({ error: dateError }, { status: 400 });

    // Joining date can't move after a last working date that is already saved
    if (data.joiningDate && emp.lastWorkingDate && new Date(data.joiningDate) > emp.lastWorkingDate) {
      return NextResponse.json(
        { error: "Joining date cannot be after the saved last working date" },
        { status: 400 }
      );
    }

    emp.set(data);
    await emp.save(); // runs the schema validation (name and joining date required)
    return NextResponse.json(emp);
  } catch (err) {
    if (err.name === "ValidationError") {
      const msg = Object.values(err.errors).map((e) => e.message).join(", ");
      return NextResponse.json({ error: msg }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Server error: " + err.message }, { status: 500 });
  }
}

// Change an employee's status. No letter is needed for this.
//   { status: "resigned" | "terminated", lastWorkingDate: "YYYY-MM-DD" }  record that they left (or change the saved date)
//   { status: "active" }                                                   back to work (clears the last working date)
// A termination reason is NOT saved here: HR writes it when the termination letter is created.
export async function PATCH(req, { params }) {
  if (!(await getSessionUser())) return unauthorized(); // login + still-active check
  const { id } = await params;
  if (!isValidId(id)) return notFound();
  await connectDB();

  const body = await req.json().catch(() => ({}));
  const emp = await Employee.findById(id);
  if (!emp) return notFound();

  if (body.status === "active") {
    emp.status = "active";
    emp.lastWorkingDate = undefined; // removes the field
  } else if (body.status === "resigned" || body.status === "terminated") {
    const problem = checkLastWorkingDate(body.lastWorkingDate, emp.joiningDate);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    emp.status = body.status;
    emp.lastWorkingDate = new Date(body.lastWorkingDate);
  } else {
    return NextResponse.json({ error: 'status must be "active", "resigned" or "terminated"' }, { status: 400 });
  }

  await emp.save();
  return NextResponse.json(emp);
}

export async function DELETE(req, { params }) {
  if (!(await getSessionUser())) return unauthorized(); // login + still-active check
  const { id } = await params;
  if (!isValidId(id)) return notFound();
  await connectDB();
  const emp = await Employee.findByIdAndDelete(id);
  if (!emp) return notFound();
  await EmployeeDocument.deleteMany({ employee: id }); // don't leave orphaned files (CNIC scans...) behind
  return NextResponse.json({ ok: true });
}
