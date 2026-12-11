import { rgb, PDFString, PDFName, PDFArray } from "pdf-lib";
import { LOGO } from "./letterAssets.js";
import { textWidth } from "./pdfWidth.js";

// ============================================================================
// Proton Effect letterhead, copied from the company's own letters:
// logo at the top left, contact details at the top right (the email is a clickable link).
// To change the contact details, edit CONTACT below.
// ============================================================================

export const MARGIN = 40; // left/right page margin for the header and the letter body

const CONTACT = {
  email: "proton@protoneffect.com",
  lines: ["@theprotoneffect", "Protoneffect.com"],
};

const LINK_BLUE = rgb(0.0196, 0.388, 0.757); // #0563C1, the usual link blue
const BLACK = rgb(0.1, 0.1, 0.12);

// Makes a rectangle on the page clickable (opens `uri`)
function addLink(pdf, page, rect, uri) {
  const annot = pdf.context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: rect,
    Border: [0, 0, 0],
    A: { Type: "Action", S: "URI", URI: PDFString.of(uri) },
  });
  const ref = pdf.context.register(annot);
  const existing = page.node.lookup(PDFName.of("Annots"));
  if (existing instanceof PDFArray) existing.push(ref);
  else page.node.set(PDFName.of("Annots"), pdf.context.obj([ref]));
}

// Draws the header on `page`. `font` = regular Helvetica. Returns the y position just below the header.
export async function drawLetterhead(pdf, page, font) {
  const { width, height } = page.getSize();

  // logo, top left (the same size as on the company letters)
  const logo = await pdf.embedPng(Buffer.from(LOGO, "base64"));
  const logoW = 120;
  const logoH = (logoW * logo.height) / logo.width;
  page.drawImage(logo, { x: MARGIN, y: height - 28 - logoH, width: logoW, height: logoH });

  // contact details, right aligned at the top right
  const size = 11;
  const leading = 13.5;
  const right = width - MARGIN;
  let y = height - 40;

  const emailW = textWidth(font, CONTACT.email, size);
  page.drawText(CONTACT.email, { x: right - emailW, y, size, font, color: LINK_BLUE });
  page.drawLine({ start: { x: right - emailW, y: y - 1.8 }, end: { x: right, y: y - 1.8 }, thickness: 0.7, color: LINK_BLUE });
  addLink(pdf, page, [right - emailW, y - 3, right, y + size], `mailto:${CONTACT.email}`);

  for (const line of CONTACT.lines) {
    y -= leading;
    const w = textWidth(font, line, size);
    page.drawText(line, { x: right - w, y, size, font, color: BLACK });
  }

  return height - 28 - logoH;
}
