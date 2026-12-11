// Uploads the picked documents one by one, so a single bad file never blocks the others.
// items = [{ file, type, title, thumb? }]
// Returns { uploaded: number, failed: [{ item, error }] }
export async function uploadDocuments(employeeId, items, onProgress) {
  const failed = [];
  let done = 0;

  for (const item of items) {
    onProgress?.(done, items.length);

    const body = new FormData();
    body.append("file", item.file, item.file.name);
    body.append("type", item.type);
    body.append("title", item.title || "");
    if (item.thumb) body.append("thumb", item.thumb);

    try {
      const res = await fetch(`/api/employees/${employeeId}/documents`, { method: "POST", body });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || (res.status === 413 ? "The file is too large" : "Upload failed"));
      }
    } catch (err) {
      failed.push({ item, error: err.message });
    }
    done++;
  }

  onProgress?.(done, items.length);
  return { uploaded: items.length - failed.length, failed };
}
