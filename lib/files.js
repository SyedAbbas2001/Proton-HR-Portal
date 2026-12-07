// Looks at the first bytes of a file to find out what it really is.
// Returns { mime, ext } for PDF / JPG / PNG / WEBP, otherwise null.
export function detectFileType(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf.subarray(0, 5).toString("latin1") === "%PDF-") return { mime: "application/pdf", ext: "pdf" };
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: "image/png", ext: "png" };
  if (buf.subarray(0, 4).toString("latin1") === "RIFF" && buf.subarray(8, 12).toString("latin1") === "WEBP") return { mime: "image/webp", ext: "webp" };
  return null;
}

// Makes a file name safe to store and to put in a header
export function cleanFileName(name, ext) {
  let n = String(name || "document")
    .replace(/^.*[\\/]/, "")          // drop any folder part
    .replace(/[\u0000-\u001f"<>:*?|]/g, "") // control and risky characters
    .trim()
    .slice(0, 120);
  if (!n) n = "document";
  // make sure the extension matches what the file really is
  if (!new RegExp(`\\.${ext}$`, "i").test(n) && !(ext === "jpg" && /\.jpeg$/i.test(n))) n = n.replace(/\.[A-Za-z0-9]{1,5}$/, "") + "." + ext;
  return n;
}
