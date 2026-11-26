import { NextResponse } from "next/server";
import { getSessionUser, unauthorized } from "@/lib/session";
import { connectDB } from "@/lib/db";
import Employee from "@/models/Employee";
import { cleanEmployee, checkJoiningDate, isValidId } from "@/lib/employee";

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

// Mark a resigned employee as active again (clears the last working date)
export async function PATCH(req, { params }) {
  if (!(await getSessionUser())) return unauthorized(); // login + still-active check
  const { id } = await params;
  if (!isValidId(id)) return notFound();
  await connectDB();

  const body = await req.json().catch(() => ({}));
  if (body.status !== "active") {
    return NextResponse.json({ error: "Only status: \"active\" is supported" }, { status: 400 });
  }

  const emp = await Employee.findById(id);
  if (!emp) return notFound();
  emp.status = "active";
  emp.lastWorkingDate = undefined; // removes the field
  await emp.save();
  return NextResponse.json(emp);
}

export async function DELETE(req, { params }) {
  if (!(await getSessionUser())) return unauthorized(); // login + still-active check
  const { id } = await params;
  if (!isValidId(id)) return notFound();
  await connectDB();
  const emp = await Employee.findByIdAndDelete(id);
  return emp ? NextResponse.json({ ok: true }) : notFound();
}
