import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { formatLongDate } from "./duration.js";
import { drawLetterhead, drawFooterAddress, MARGIN } from "./letterhead.js";
import { toPdfText } from "./pdfText.js";
import { textWidth } from "./pdfWidth.js";
import { SIGNATURES } from "./letterAssets.js";

// Draws a letter as a PDF. WHAT to print comes from lib/letterTypes.js (the `build` of each letter type);
// this file only knows HOW to lay it out: header, date, address block, heading, paragraphs, signature.
//
// spec = {
//   docTitle, date ("YYYY-MM-DD", default today),
//   toBlock: ["To,", "Name", ...] | null,
//   heading: { text, align: "center"|"left", underline, size, bold } | null,
//   subject: "Probation Extension Letter" | null,         printed as bold "Subject: ..."
//   greeting: { text, bold } | null,
//   paragraphs: [ "text with **bold** words" ],
//   closing: "Regards,",
//   signatory: { id, name, designation },
//   footerAddress: true | false,
// }

const BLACK = rgb(0.1, 0.1, 0.12);
const W = 595;  // A4
const H = 842;
const SIZE = 11;     // body text size
const LEADING = 17;  // distance between lines
const GAP = 10;      // extra space between paragraphs

// "some **bold** words" -> words, each knowing if it is bold and if a space comes before it
function tokenize(text) {
  const out = [];
  let bold = false;
  let space = false;
  for (const part of String(text).split("**")) {
    for (const piece of part.split(/(\s+)/)) {
      if (!piece) continue;
      if (/^\s+$/.test(piece)) { space = true; continue; }
      out.push({ text: piece, bold, space: space && out.length > 0 });
      space = false;
    }
    bold = !bold;
  }
  return out;
}

// Splits words into lines that fit `maxWidth`
function wrap(tokens, fonts, size, maxWidth) {
  const spaceW = fonts.regular.widthOfTextAtSize(" ", size);
  const lines = [];
  let line = [];
  let width = 0;
  for (const t of tokens) {
    const w = textWidth(t.bold ? fonts.bold : fonts.regular, t.text, size);
    const gap = line.length && t.space ? spaceW : 0;
    if (line.length && width + gap + w > maxWidth) { lines.push(line); line = []; width = 0; }
    const g = line.length && t.space ? spaceW : 0;
    line.push({ ...t, gap: g, w });
    width += g + w;
  }
  if (line.length) lines.push(line);
  return lines;
}

export async function renderLetter(spec) {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts = { regular, bold };
  pdf.setTitle(toPdfText(spec.docTitle || "Letter"));
  pdf.setCreator("Proton Effect HR Portal");

  let page = pdf.addPage([W, H]);
  const left = MARGIN;
  const right = W - MARGIN;
  const bodyWidth = right - left;
  const bottomLimit = spec.footerAddress ? 125 : 60; // keep text clear of the page bottom (and of the address footer)
  let y = 0;

  await drawLetterhead(pdf, page, regular);

  // ---- date, right aligned ----
  const dateText = spec.date
    ? formatLongDate(spec.date)                                   // "YYYY-MM-DD" typed by HR
    : formatLongDate(new Date(), { timeZone: "Asia/Karachi" });   // today in Pakistan
  page.drawText(dateText, { x: right - textWidth(regular, dateText, SIZE), y: H - 128, size: SIZE, font: regular, color: BLACK });
  y = H - 172;

  const newPage = () => { page = pdf.addPage([W, H]); y = H - 60; };
  const need = (height) => { if (y - height < bottomLimit) newPage(); };

  // ---- "To," block ----
  if (spec.toBlock?.length) {
    for (const line of spec.toBlock) {
      page.drawText(toPdfText(line), { x: left, y, size: SIZE, font: regular, color: BLACK });
      y -= 15;
    }
    y -= 14;
  }

  // ---- heading (title) ----
  if (spec.heading) {
    const h = spec.heading;
    const font = h.bold ? bold : regular;
    const size = h.size || 14;
    const tw = textWidth(font, h.text, size);
    const x = h.align === "center" ? (W - tw) / 2 : left;
    page.drawText(h.text, { x, y, size, font, color: BLACK });
    if (h.underline) page.drawLine({ start: { x, y: y - 3 }, end: { x: x + tw, y: y - 3 }, thickness: 0.9, color: BLACK });
    y -= h.underline ? 40 : 34;
  }

  // ---- subject ----
  if (spec.subject) {
    page.drawText(`Subject: ${toPdfText(spec.subject)}`, { x: left, y, size: SIZE, font: bold, color: BLACK });
    y -= 30;
  }

  // ---- greeting ----
  if (spec.greeting) {
    page.drawText(toPdfText(spec.greeting.text), { x: left, y, size: SIZE, font: spec.greeting.bold ? bold : regular, color: BLACK });
    y -= LEADING + GAP;
  }

  // ---- paragraphs (with **bold** words) ----
  for (const p of spec.paragraphs || []) {
    for (const line of wrap(tokenize(p), fonts, SIZE, bodyWidth)) {
      need(LEADING);
      let x = left;
      for (const t of line) {
        x += t.gap;
        page.drawText(t.text, { x, y, size: SIZE, font: t.bold ? bold : regular, color: BLACK });
        x += t.w;
      }
      y -= LEADING;
    }
    y -= GAP;
  }

  // ---- closing: "Regards," + signature image + name + job title ----
  const signatory = spec.signatory || {};
  need(125);
  y -= 14;
  page.drawText(spec.closing || "Regards,", { x: left, y, size: SIZE, font: regular, color: BLACK });

  const sigBase64 = SIGNATURES[signatory.id];
  let sigH = 30; // blank space when there is no signature image
  if (sigBase64) {
    const sig = await pdf.embedPng(Buffer.from(sigBase64, "base64"));
    sigH = 42;
    const sigW = (sigH * sig.width) / sig.height;
    page.drawImage(sig, { x: left - 2, y: y - 6 - sigH, width: sigW, height: sigH });
  }
  y -= 6 + sigH + 14;
  page.drawText(toPdfText(signatory.name || "HR Department"), { x: left, y, size: SIZE, font: regular, color: BLACK });
  if (signatory.designation) {
    y -= 15;
    page.drawText(toPdfText(signatory.designation), { x: left, y, size: SIZE, font: regular, color: BLACK });
  }

  if (spec.footerAddress) drawFooterAddress(page, regular);

  return pdf.save();
}
