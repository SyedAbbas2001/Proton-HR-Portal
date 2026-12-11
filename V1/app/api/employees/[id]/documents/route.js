import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Employee from "@/models/Employee";
import EmployeeDocument from "@/models/EmployeeDocument";
import { getSessionUser, unauthorized } from "@/lib/session";
import { isValidId } from "@/lib/employee";
import { DOCUMENT_TYPES, MAX_FILE_BYTES, MAX_DOCS_PER_EMPLOYEE } from "@/lib/documentTypes";
import { detectFileType, cleanFileName } from "@/lib/files";

const fail = (error, status) => NextResponse.json({ error }, { status });

// What the browser gets back about a document (never the file bytes)
export const toMeta = (d) => ({
  _id: d._id,
  type: d.type,
  title: d.title || "",
  fileName: d.fileName,
  mimeType: d.mimeType,
  size: d.size,
  thumb: d.thumb || "",
  uploadedBy: d.uploadedBy,
  createdAt: d.createdAt,
});

// List the documents of one employee
export async function GET(req, { params }) {
  const user = await getSessionUser();
  if (!user) return unauthorized();

  const { id } = await params;
  if (!isValidId(id)) return fail("Employee not found", 404);

  const docs = await EmployeeDocument.find({ employee: id }).sort({ createdAt: -1 });
  return NextResponse.json(docs.map(toMeta));
}

// Upload ONE document. Form fields: file, type, title (optional).
// The browser calls this once per file, so one bad file never blocks the others.
export async function POST(req, { params }) {
  const user = await getSessionUser();
  if (!user) return unauthorized();

  const { id } = await params;
  if (!isValidId(id)) return fail("Employee not found", 404);

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") return fail("No file received", 400);

  const type = String(form.get("type") || "other");
  const title = String(form.get("title") || "").trim().slice(0, 100);
  if (!DOCUMENT_TYPES.some((t) => t.value === type)) return fail("Unknown document type", 400);
  if (file.size === 0) return fail("The file is empty", 400);
  if (file.size > MAX_FILE_BYTES) return fail("The file is larger than 4 MB", 413);

  await connectDB();
  if (!(await Employee.findById(id))) return fail("Employee not found", 404);
  if ((await EmployeeDocument.countDocuments({ employee: id })) >= MAX_DOCS_PER_EMPLOYEE) {
    return fail(`An employee can have at most ${MAX_DOCS_PER_EMPLOYEE} documents`, 400);
  }

  // Decide the type from the file's own bytes, not from its name or what the browser claims
  const data = Buffer.from(await file.arrayBuffer());
  const detected = detectFileType(data);
  if (!detected) return fail("Only PDF, JPG, PNG or WEBP files are allowed", 400);

  // Optional small preview picture made by the browser. Never trusted: it must be a small
  // JPEG data URL that really starts like a JPEG, and only for image files. Otherwise it is ignored.
  let thumb = "";
  const rawThumb = form.get("thumb");
  if (typeof rawThumb === "string" && detected.mime.startsWith("image/") && rawThumb.length <= 60000 &&
      /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(rawThumb)) {
    const head = Buffer.from(rawThumb.slice(23, 60), "base64"); // first bytes of the picture
    if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) thumb = rawThumb;
  }

  const doc = await EmployeeDocument.create({
    employee: id,
    type,
    title,
    fileName: cleanFileName(file.name, detected.ext),
    mimeType: detected.mime,
    size: data.length,
    thumb,
    data,
    uploadedBy: user.username,
  });
  return NextResponse.json(toMeta(doc), { status: 201 });
}
