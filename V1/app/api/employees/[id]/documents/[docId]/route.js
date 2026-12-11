import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import EmployeeDocument from "@/models/EmployeeDocument";
import { getSessionUser, unauthorized } from "@/lib/session";
import { isValidId } from "@/lib/employee";

const notFound = () => NextResponse.json({ error: "Document not found" }, { status: 404 });

// Open (inline) or download (?download=1) a document. Only for logged-in users.
export async function GET(req, { params }) {
  if (!(await getSessionUser())) return unauthorized();

  const { id, docId } = await params;
  if (!isValidId(id) || !isValidId(docId)) return notFound();

  await connectDB();
  // matching BOTH ids means a document can't be opened through another employee's URL
  const doc = await EmployeeDocument.findOne({ _id: docId, employee: id }).select("+data");
  if (!doc) return notFound();

  const bytes = Buffer.from(doc.data);
  const download = new URL(req.url).searchParams.get("download") === "1";
  const asciiName = doc.fileName.replace(/[^\x20-\x7e]/g, "_");

  return new Response(bytes, {
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Length": String(bytes.length),
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(doc.fileName)}`,
      "Cache-Control": "private, no-store", // sensitive: never keep a copy in shared caches
    },
  });
}

export async function DELETE(req, { params }) {
  if (!(await getSessionUser())) return unauthorized();

  const { id, docId } = await params;
  if (!isValidId(id) || !isValidId(docId)) return notFound();

  await connectDB();
  const result = await EmployeeDocument.deleteOne({ _id: docId, employee: id });
  return result.deletedCount ? NextResponse.json({ ok: true }) : notFound();
}
