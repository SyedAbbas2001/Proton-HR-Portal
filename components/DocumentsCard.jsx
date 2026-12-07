"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "nextjs-toploader/app";
import { Plus, Eye, Download, Trash2, FileText, Image as ImageIcon, Paperclip } from "lucide-react";
import Modal from "./Modal";
import ConfirmDialog from "./ConfirmDialog";
import DocumentPicker from "./DocumentPicker";
import DocumentPreview from "./DocumentPreview";
import { Sk } from "./Skeletons";
import { useToast } from "./Toast";
import { typeLabel, formatSize } from "@/lib/documentTypes";
import { uploadDocuments } from "@/lib/uploadDocuments";

const fmtDate = (d) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

// All documents of one employee: view, download, delete, and add more at any time
export default function DocumentsCard({ employeeId }) {
  const router = useRouter();
  const toast = useToast();

  const [docs, setDocs] = useState(null); // null = still loading
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [items, setItems] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState("");
  const [uploadErrors, setUploadErrors] = useState([]);
  const [previewIndex, setPreviewIndex] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/employees/${employeeId}/documents`);
    if (res.status === 401) return router.push("/login");
    if (!res.ok) return setError("Could not load documents");
    setDocs(await res.json());
    setError("");
  }, [employeeId, router]);
  useEffect(() => { load(); }, [load]);

  function closeAdd() {
    if (uploading) return;
    setAdding(false); setItems([]); setUploadErrors([]);
  }

  async function upload() {
    setUploading(true);
    setUploadErrors([]);
    const { uploaded, failed } = await uploadDocuments(employeeId, items, (done, total) => setProgress(`Uploading ${Math.min(done + 1, total)} of ${total}...`));
    setUploading(false);
    setProgress("");
    if (uploaded) { toast(`${uploaded} document${uploaded === 1 ? "" : "s"} uploaded`); load(); }
    if (failed.length) {
      // keep only the files that failed, so "Upload" can simply be pressed again
      setItems(failed.map((f) => f.item));
      setUploadErrors(failed.map((f) => `${f.item.file.name}: ${f.error}`));
      return;
    }
    closeAdd();
  }

  async function confirmDelete() {
    setDeleting(true);
    const res = await fetch(`/api/employees/${employeeId}/documents/${toDelete._id}`, { method: "DELETE" });
    setDeleting(false);
    if (!res.ok) return toast("Could not delete the document", "error");
    toast("Document deleted");
    setToDelete(null);
    load();
  }

  const base = (d) => `/api/employees/${employeeId}/documents/${d._id}`;

  // What the viewer needs for each saved document
  const previewItems = (docs || []).map((d) => ({
    key: d._id,
    src: base(d),
    mimeType: d.mimeType,
    title: d.title || typeLabel(d.type),
    subtitle: [typeLabel(d.type), d.fileName, formatSize(d.size)].join(" · "),
    downloadHref: `${base(d)}?download=1`,
    fileName: d.fileName,
  }));

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2>Documents</h2>
          <p>CNIC, degrees, forms and anything else for this employee.</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setAdding(true)}>
          <Plus size={16} /> Add documents
        </button>
      </div>

      <div className="card-body" style={{ paddingTop: 8, paddingBottom: 8 }}>
        {error ? (
          <div className="alert" style={{ margin: "12px 0" }}>{error}</div>
        ) : docs === null ? (
          [0, 1, 2].map((i) => (
            <div key={i} className="doc-row">
              <Sk w={40} h={40} r={10} />
              <div className="grow" style={{ display: "grid", gap: 6 }}><Sk w={180} /><Sk w={260} h={10} /></div>
            </div>
          ))
        ) : docs.length === 0 ? (
          <div className="empty" style={{ padding: "28px 0" }}>
            <Paperclip size={22} style={{ marginBottom: 6 }} />
            <h3>No documents yet</h3>
            Use <b>Add documents</b> to upload a CNIC, degree or any other form.
          </div>
        ) : (
          docs.map((d, i) => {
            const isImage = d.mimeType.startsWith("image/");
            const Icon = isImage ? ImageIcon : FileText;
            // saved thumbnail if there is one (older uploads: fall back to the image itself)
            const thumbSrc = d.thumb || (isImage ? base(d) : "");
            return (
              <div key={d._id} className="doc-row">
                <button type="button" className="doc-thumb" onClick={() => setPreviewIndex(i)} aria-label={`Preview ${d.fileName}`}>
                  {thumbSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumbSrc} alt="" loading="lazy" />
                  ) : (
                    <Icon size={20} />
                  )}
                </button>
                <div className="grow">
                  <b>{d.title || typeLabel(d.type)}</b>
                  <span className="sub">{[d.title ? typeLabel(d.type) : null, d.fileName, formatSize(d.size), fmtDate(d.createdAt)].filter(Boolean).join(" · ")}</span>
                </div>
                <div className="row-actions">
                  <button className="btn btn-secondary btn-sm" onClick={() => setPreviewIndex(i)}><Eye size={14} /> Preview</button>
                  <a className="btn btn-secondary btn-sm" href={`${base(d)}?download=1`}><Download size={14} /> Download</a>
                  <button className="icon-btn" style={{ color: "var(--danger)" }} onClick={() => setToDelete(d)} aria-label="Delete document"><Trash2 size={17} /></button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {adding && (
        <Modal
          title="Add documents"
          description="Pick one or many files and set what each one is."
          width={760}
          onClose={closeAdd}
          footer={
            <>
              <button className="btn btn-secondary" onClick={closeAdd} disabled={uploading}>Cancel</button>
              <button className="btn btn-primary" onClick={upload} disabled={uploading || items.length === 0}>
                {uploading ? progress || "Uploading..." : `Upload ${items.length || ""} ${items.length === 1 ? "file" : "files"}`}
              </button>
            </>
          }
        >
          <DocumentPicker items={items} onChange={setItems} disabled={uploading} />
          {uploadErrors.length > 0 && (
            <div className="alert">
              <b>These could not be uploaded (they are still in the list, fix or remove them):</b>
              <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>{uploadErrors.map((e) => <li key={e}>{e}</li>)}</ul>
            </div>
          )}
        </Modal>
      )}

      {previewIndex !== null && (
        <DocumentPreview items={previewItems} index={previewIndex} onIndex={setPreviewIndex} onClose={() => setPreviewIndex(null)} />
      )}

      {toDelete && (
        <ConfirmDialog
          danger
          title="Delete document?"
          message={`"${toDelete.title || toDelete.fileName}" will be permanently removed. This cannot be undone.`}
          confirmLabel="Delete"
          loading={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  );
}
