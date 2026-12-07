// "Ayesha Khan" -> "AK"
export const initials = (name = "") =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || "").join("");

// DB date -> value for <input type="date"> ("2024-01-15")
export const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");

// Today's date in the browser's own timezone, as "YYYY-MM-DD"
export const todayInput = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

// Saves a Blob as a file in the browser
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// "Ayesha Khan" -> "Ayesha-Khan" (safe for file names)
export const fileSafe = (s = "") => s.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "") || "employee";
