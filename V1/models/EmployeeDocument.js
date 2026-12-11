import mongoose from "mongoose";

// One uploaded file (CNIC scan, degree, any form...). Many per employee, each with its own type/title.
// The file itself lives in `data`. It is a separate collection and `select: false`, so lists
// of employees/documents never drag the file bytes along.
const EmployeeDocumentSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true, index: true },
    type: { type: String, required: true },          // see lib/documentTypes.js
    title: { type: String, trim: true, maxlength: 100 }, // optional, e.g. "Front side", "BS Computer Science"
    fileName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    thumb: { type: String, maxlength: 60000 },        // tiny JPEG preview (data URL) for images, so lists load fast
    data: { type: Buffer, required: true, select: false },
    uploadedBy: String,                               // username of who uploaded it
  },
  { timestamps: true }
);

// In dev mode, avoid compiling the model twice by checking first
export default mongoose.models.EmployeeDocument || mongoose.model("EmployeeDocument", EmployeeDocumentSchema);
