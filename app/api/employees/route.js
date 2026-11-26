import { NextResponse } from "next/server";
import { getSessionUser, unauthorized } from "@/lib/session";
import { connectDB } from "@/lib/db";
import Employee from "@/models/Employee";
import { cleanEmployee, checkJoiningDate } from "@/lib/employee";

// List all employees
export async function GET() {
  if (!(await getSessionUser())) return unauthorized(); // login + still-active check
  await connectDB();
  const employees = await Employee.find().sort({ createdAt: -1 });
  return NextResponse.json(employees);
}

// Add a new employee
export async function POST(req) {
  if (!(await getSessionUser())) return unauthorized(); // login + still-active check
  try {
    await connectDB();
    const data = cleanEmployee(await req.json());

    const dateError = checkJoiningDate(data);
    if (dateError) return NextResponse.json({ error: dateError }, { status: 400 });

    const employee = await Employee.create(data);
    return NextResponse.json(employee, { status: 201 });
  } catch (err) {
    if (err.name === "ValidationError") {
      const msg = Object.values(err.errors).map((e) => e.message).join(", ");
      return NextResponse.json({ error: msg }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Server error: " + err.message }, { status: 500 });
  }
}
