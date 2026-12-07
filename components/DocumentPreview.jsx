"use client";
import { useEffect, useState } from "react";
import { X, ChevronLeft, ChevronRight, Download, ExternalLink } from "lucide-react";

// Full-screen viewer for images and PDFs. Works for files picked on this device (blob: URLs)
// and for saved documents (API URLs).
//   items = [{ key, src, mimeType, title, subtitle, downloadHref?, fileName? }]
//   index = which one is open, onIndex = change it, onClose = close the viewer
export default function DocumentPreview({ items, index, onIndex, onClose }) {
  const item = items[index];
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => setZoomed(false), [index]);

  // Esc closes, left/right arrows move between documents
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && index > 0) onIndex(index - 1);
      if (e.key === "ArrowRight" && index < items.length - 1) onIndex(index + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, items.length, onIndex, onClose]);

  if (!item) return null;
  const isPdf = item.mimeType === "application/pdf";
  const stop = (e) => e.stopPropagation();

  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-label="Document preview">
      <div className="viewer-bar" onMouseDown={stop}>
        <div className="viewer-title">
          <b>{item.title}</b>
          <span>{item.subtitle}{items.length > 1 ? ` · ${index + 1} of ${items.length}` : ""}</span>
        </div>
        <div className="viewer-actions">
          <a className="viewer-btn" href={item.src} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} /> Open in new tab</a>
          <a className="viewer-btn" href={item.downloadHref || item.src} download={item.fileName || undefined}><Download size={16} /> Download</a>
          <button className="viewer-btn icon" onClick={onClose} aria-label="Close preview"><X size={18} /></button>
        </div>
      </div>

      <div className="viewer-stage" onMouseDown={onClose}>
        {index > 0 && (
          <button className="viewer-nav left" onMouseDown={stop} onClick={() => onIndex(index - 1)} aria-label="Previous document"><ChevronLeft size={26} /></button>
        )}

        {isPdf ? (
          // The browser's own PDF viewer. If a phone can't show it inline, use "Open in new tab".
          <iframe key={item.key} className="viewer-pdf" src={item.src} title={item.title} onMouseDown={stop} />
        ) : (
          <div className={`viewer-img-wrap ${zoomed ? "zoomed" : ""}`} onMouseDown={stop}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={item.key} src={item.src} alt={item.title} className={zoomed ? "zoomed" : ""} onClick={() => setZoomed((z) => !z)} title={zoomed ? "Click to fit" : "Click to zoom"} />
          </div>
        )}

        {index < items.length - 1 && (
          <button className="viewer-nav right" onMouseDown={stop} onClick={() => onIndex(index + 1)} aria-label="Next document"><ChevronRight size={26} /></button>
        )}
      </div>
    </div>
  );
}
