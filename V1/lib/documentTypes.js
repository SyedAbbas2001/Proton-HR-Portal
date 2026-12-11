// Document settings shared by the browser and the server.

// The "Type" dropdown. To add a type, add one line here (value = saved in the database).
export const DOCUMENT_TYPES = [
  { value: "cnic", label: "CNIC" },
  { value: "degree", label: "Degree / Transcript" },
  { value: "certificate", label: "Certificate" },
  { value: "cv", label: "CV / Resume" },
  { value: "contract", label: "Contract / Offer letter" },
  { value: "photo", label: "Photo" },
  { value: "other", label: "Other" },
];

export const typeLabel = (value) => DOCUMENT_TYPES.find((t) => t.value === value)?.label || "Other";

// 4 MB per file: Vercel rejects request bodies larger than 4.5 MB.
export const MAX_FILE_BYTES = 4 * 1024 * 1024;
export const MAX_DOCS_PER_EMPLOYEE = 30;
export const ACCEPT = "application/pdf,image/jpeg,image/png,image/webp";

// Pre-selects a sensible type from the file name ("ali_cnic_front.jpg" -> CNIC). The user can change it.
export function guessType(fileName = "") {
  const n = fileName.toLowerCase();
  if (/cnic|\bnic\b|id[-_ ]?card/.test(n)) return "cnic";
  if (/degree|transcript|marksheet|diploma/.test(n)) return "degree";
  if (/certificate|\bcert\b/.test(n)) return "certificate";
  if (/\bcv\b|resume/.test(n)) return "cv";
  if (/contract|offer|appointment/.test(n)) return "contract";
  if (/photo|picture|passport/.test(n)) return "photo";
  return "other";
}

export const formatSize = (bytes) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
