"use client";
import { useEffect, useRef, useState } from "react";
import { Upload, X, FileText, Image as ImageIcon, Eye } from "lucide-react";
import DocumentPreview from "./DocumentPreview";
import { DOCUMENT_TYPES, ACCEPT, guessType, formatSize, typeLabel } from "@/lib/documentTypes";
import { prepareFile, makeThumb } from "@/lib/prepareFile";

const isPdfFile = (f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);

let counter = 0; // simple unique ids for the rows

// A flexible list of documents. The parent owns `items` and gets every change through `onChange`.
// Each item: { id, file, type, title, previewUrl, thumb }
export default function DocumentPicker({ items, onChange, disabled }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problems, setProblems] = useState([]); // files that were skipped, with the reason
  const [previewIndex, setPreviewIndex] = useState(null); // which picked file is open in the viewer

  // Free the temporary preview URLs when the picker goes away
  const itemsRef = useRef(items);
  itemsRef.current = items;
  useEffect(() => () => itemsRef.current.forEach((it) => it.previewUrl && URL.revokeObjectURL(it.previewUrl)), []);

  async function addFiles(fileList) {
    const files = [...fileList];
    if (!files.length) return;
    setBusy(true);

    const added = [];
    const skipped = [];
    for (const file of files) {
      try {
        const ready = await prepareFile(file); // checks type and size, shrinks big photos
        const pdf = isPdfFile(ready);
        // a temporary local address so the file can be previewed before it is uploaded
        const previewUrl = URL.createObjectURL(pdf && ready.type !== "application/pdf" ? new Blob([ready], { type: "application/pdf" }) : ready);
        const thumb = pdf ? "" : await makeThumb(ready); // tiny picture saved with the document
        added.push({ id: `doc-${++counter}`, file: ready, type: guessType(file.name), title: "", previewUrl, thumb });
      } catch (err) {
        skipped.push(`${file.name}: ${err.message}`);
      }
    }
    setBusy(false);
    setProblems(skipped);
    if (added.length) onChange([...items, ...added]);
    if (inputRef.current) inputRef.current.value = ""; // lets the same file be picked again
  }

  const update = (id, patch) => onChange(items.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  const remove = (id) => {
    const gone = items.find((it) => it.id === id);
    if (gone?.previewUrl) URL.revokeObjectURL(gone.previewUrl);
    setPreviewIndex(null);
    onChange(items.filter((it) => it.id !== id));
  };

  // What the viewer needs for each picked file
  const previewItems = items.map((it) => ({
    key: it.id,
    src: it.previewUrl,
    mimeType: isPdfFile(it.file) ? "application/pdf" : it.file.type,
    title: it.title || it.file.name,
    subtitle: `${typeLabel(it.type)} · ${formatSize(it.file.size)}`,
    fileName: it.file.name,
  }));

  return (
    <div>
      <div
        className={`dropzone ${dragging ? "dragging" : ""} ${disabled ? "disabled" : ""}`}
        onClick={() => !disabled && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); if (!disabled) addFiles(e.dataTransfer.files); }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !disabled && inputRef.current?.click()}
      >
        <Upload size={22} />
        <div>
          <b>{busy ? "Preparing files..." : "Click to choose files, or drag them here"}</b>
          <span>You can pick many at once: CNIC, degrees, forms. PDF or photos, up to 4 MB each (big photos are shrunk automatically).</span>
        </div>
        <input ref={inputRef} type="file" accept={ACCEPT} multiple hidden disabled={disabled} onChange={(e) => addFiles(e.target.files)} />
      </div>

      {problems.length > 0 && (
        <div className="alert" style={{ marginTop: 12 }}>
          <b>These files were skipped:</b>
          <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
            {problems.map((p) => <li key={p}>{p}</li>)}
          </ul>
        </div>
      )}

      {items.length > 0 && (
        <div className="picker-list">
          {items.map((it) => {
            const pdf = isPdfFile(it.file);
            const Icon = pdf ? FileText : ImageIcon;
            const index = items.indexOf(it);
            return (
              <div key={it.id} className="picker-row">
                <button type="button" className="doc-thumb" onClick={() => setPreviewIndex(index)} aria-label={`Preview ${it.file.name}`}>
                  {!pdf && it.previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={it.previewUrl} alt="" />
                  ) : (
                    <Icon size={20} />
                  )}
                </button>
                <div className="picker-file">
                  <b title={it.file.name}>{it.file.name}</b>
                  <span>{formatSize(it.file.size)}</span>
                </div>
                <select className="select" value={it.type} onChange={(e) => update(it.id, { type: e.target.value })} disabled={disabled} aria-label="Document type">
                  {DOCUMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
                <input
                  className="field"
                  placeholder="Title (optional), e.g. Front side"
                  maxLength={100}
                  value={it.title}
                  onChange={(e) => update(it.id, { title: e.target.value })}
                  disabled={disabled}
                />
                <div className="row-actions">
                  <button type="button" className="icon-btn" style={{ color: "var(--navy)" }} onClick={() => setPreviewIndex(index)} aria-label="Preview file" title="Preview">
                    <Eye size={18} />
                  </button>
                  <button type="button" className="icon-btn" style={{ color: "var(--muted)" }} onClick={() => remove(it.id)} disabled={disabled} aria-label="Remove file" title="Remove">
                    <X size={18} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {previewIndex !== null && (
        <DocumentPreview items={previewItems} index={previewIndex} onIndex={setPreviewIndex} onClose={() => setPreviewIndex(null)} />
      )}
    </div>
  );
}
