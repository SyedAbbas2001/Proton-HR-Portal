import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { getDuration, formatDuration, formatDate } from "./duration.js";
<<<<<<< HEAD
import { drawLetterhead, headerHeight, ORANGE, NAVY } from "./letterhead.js";

// Brand colors (ORANGE and NAVY) come from lib/letterhead.js. TEAL is the accent under the title.
=======

// Proton Effect colors (pdf-lib uses 0 to 1 for each channel)
const BRAND = rgb(0.871, 0.271, 0.157); // #DE4528
const NAVY = rgb(0.165, 0.18, 0.478);   // #2A2E7A
const TEAL = rgb(0.176, 0.831, 0.749);  // #2DD4BF
>>>>>>> origin/main
const GRAY = rgb(0.35, 0.35, 0.4);
const BLACK = rgb(0.1, 0.1, 0.12);

// The standard PDF fonts only understand Latin characters.
// So we strip accents and drop any remaining non-Latin characters.
const safe = (s = "") =>
  String(s)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, "");

// Splits long text into lines so it stays within the page width
function wrapText(text, font, size, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(test, size) <= maxWidth) {
      line = test;
    } else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function buildExperienceLetter(emp, opts = {}) {
  const company = safe(opts.company || process.env.COMPANY_NAME || "Proton Effect");
  const signatory = safe(opts.signatory || process.env.HR_SIGNATORY || "HR Department");

  const name = safe(emp.name);
  // The last working date is chosen when the letter is generated (opts.lastWorkingDate).
  // No date = the employee is still working, so we count up to today.
  const lastWorkingDate = opts.lastWorkingDate || null;
  const resigned = Boolean(lastWorkingDate);
  const endDate = resigned ? lastWorkingDate : new Date();
  const duration = formatDuration(getDuration(emp.joiningDate, endDate));

  const role = emp.designation ? ` as ${safe(emp.designation)}` : "";
  const dept = emp.department ? ` in the ${safe(emp.department)} department` : "";
  const joined = formatDate(emp.joiningDate);

  const paragraphs = [];
  if (resigned) {
    paragraphs.push(
      `This is to certify that ${name} worked with ${company}${role}${dept} ` +
        `from ${joined} to ${formatDate(lastWorkingDate)}, ` +
        `a total period of ${duration}.`
    );
    paragraphs.push("During this period, we found their conduct and work to be satisfactory.");
    paragraphs.push("We wish them all the best in their future endeavours.");
  } else {
    paragraphs.push(
      `This is to certify that ${name} has been working with ${company}${role}${dept} ` +
        `since ${joined} and is currently employed with us. ` +
        `Total service to date: ${duration}.`
    );
    paragraphs.push("During this period, we found their conduct and work to be satisfactory.");
    paragraphs.push("This letter is issued at the request of the employee.");
  }

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]); // A4
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const W = 595;
  const margin = 55;

  // ---- Letterhead (logo, orange band, navy strip): see lib/letterhead.js ----
  drawLetterhead(page, font);
  const contentTop = 842 - headerHeight(W); // everything else sits below the header

  // ---- Title (centered) ----
  const title = "EXPERIENCE LETTER";
  const titleW = bold.widthOfTextAtSize(title, 22);
  const titleY = contentTop - 52;
  page.drawText(title, { x: (W - titleW) / 2, y: titleY, size: 22, font: bold, color: NAVY });
  page.drawRectangle({ x: (W - 60) / 2, y: titleY - 13, width: 60, height: 3, color: ORANGE });

  // ---- Date and reference ----
  const ref = `PE/EXP/${new Date().getFullYear()}/${String(emp._id || "0000").slice(-5).toUpperCase()}`;
  page.drawText(`Date: ${formatDate(new Date(), "Asia/Karachi")}`, { x: margin, y: titleY - 55, size: 11, font, color: GRAY });
  page.drawText(`Ref: ${ref}`, { x: margin, y: titleY - 71, size: 11, font, color: GRAY });

  // ---- Body ----
  let y = titleY - 111;
  page.drawText("To Whom It May Concern,", { x: margin, y, size: 12, font: bold, color: BLACK });
  y -= 30;

  const size = 12;
  const lineHeight = 19;
  for (const p of paragraphs) {
    for (const line of wrapText(p, font, size, W - margin * 2)) {
      page.drawText(line, { x: margin, y, size, font, color: BLACK });
      y -= lineHeight;
    }
    y -= 10; // gap between paragraphs
  }

  // ---- Signature ----
  y -= 20;
  page.drawText("Sincerely,", { x: margin, y, size: 12, font, color: BLACK });
  y -= 50;
  page.drawRectangle({ x: margin, y: y + 14, width: 150, height: 1, color: GRAY });
  page.drawText(signatory, { x: margin, y, size: 12, font: bold, color: BLACK });
  page.drawText(company, { x: margin, y: y - 16, size: 11, font, color: GRAY });

<<<<<<< HEAD
=======
  // ---- Footer ----
  page.drawRectangle({ x: 0, y: 50, width: W, height: 2, color: BRAND });
  const foot = `${company} | Confidential`;
  const footW = font.widthOfTextAtSize(foot, 9);
  page.drawText(foot, { x: (W - footW) / 2, y: 34, size: 9, font, color: GRAY });

>>>>>>> origin/main
  return pdf.save();
}
