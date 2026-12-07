import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { getDuration, formatDuration, formatLongDate } from "./duration.js";
import { drawLetterhead, MARGIN } from "./letterhead.js";
import { toPdfText } from "./pdfText.js";
import { SIGNATURES } from "./letterAssets.js";

const BLACK = rgb(0.1, 0.1, 0.12);
const W = 595;  // A4
const H = 842;
const SIZE = 11;     // body text size
const LEADING = 17;  // distance between lines
const GAP = 10;      // extra space between paragraphs

// Splits long text into lines that fit `maxWidth`
function wrapText(text, font, size, maxWidth) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const test = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(test, size) <= maxWidth) line = test;
    else { if (line) lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  return lines;
}


// "a" or "an" for the job title: an SEO Executive, an HR Manager, an Office Manager, a Senior Developer
function withArticle(title) {
  const first = title.trim().split(/\s+/)[0] || "";
  const isAcronym = first.length > 1 && first === first.toUpperCase() && /^[A-Z]+$/.test(first);
  const vowelSound = isAcronym ? /^[AEFHILMNORSX]/.test(first) : /^[aeiou]/i.test(first) && !/^(uni|use|usu|uti|eu|one)/i.test(first);
  return `${vowelSound ? "an" : "a"} ${title}`;
}

// HR types the reason / note in a text box: blank lines make new paragraphs
const toParagraphs = (text) =>
  toPdfText(text || "").split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);

// The paragraphs of each letter type (all the wording lives here, edit freely)
function experienceParagraphs(emp, company, lastWorkingDate) {
  const name = toPdfText(emp.name);
  const role = emp.designation ? ` as ${withArticle(toPdfText(emp.designation))}` : "";
  const joined = formatLongDate(emp.joiningDate, { ordinal: true });

  if (!lastWorkingDate) {
    // still working here
    return [
      `This is to certify that ${name} has been employed with ${company} since ${joined}, and is currently working with us${role}.`,
      `${name} has consistently demonstrated professionalism, dedication, and a strong work ethic. Their performance has been satisfactory, and they have contributed positively to the team and organizational goals.`,
      "This letter is being issued at the request of the employee for their personal/professional use.",
      `We wish ${name} continued success in their career.`,
    ];
  }
  // has left
  const left = formatLongDate(lastWorkingDate, { ordinal: true });
  const total = formatDuration(getDuration(emp.joiningDate, lastWorkingDate));
  return [
    `This is to certify that ${name} was employed with ${company} from ${joined} to ${left}${role}, a total period of ${total}.`,
    `${name} consistently demonstrated professionalism, dedication, and a strong work ethic. Their performance was satisfactory, and they contributed positively to the team and organizational goals.`,
    "This letter is being issued at the request of the employee for their personal/professional use.",
    `We wish ${name} continued success in their career.`,
  ];
}

function terminationParagraphs(company, { variant, effectiveDate, reason, note }) {
  const effective = formatLongDate(effectiveDate);
  const paragraphs = [
    `This letter serves as formal notice of the termination of your employment with ${company}, effective ${effective}.`,
  ];
  if (variant === "reason") {
    paragraphs.push(...toParagraphs(reason)); // written by HR
    paragraphs.push("Therefore, management has decided to terminate your employment.");
  } else {
    paragraphs.push("Management has decided to end your employment with the company. Please return all company property and complete the clearance formalities with the HR department.");
  }
  paragraphs.push(...toParagraphs(note)); // optional extra paragraph(s), e.g. outstanding payments
  paragraphs.push("We wish you success in your future endeavours.");
  return paragraphs;
}

// Builds the letter and returns the PDF bytes.
//   emp   = the employee record
//   opts  = {
//     kind: "experience" | "termination",
//     letterDate: Date | "YYYY-MM-DD" (default: today),
//     company, signatory: { id, name, designation } (see lib/signatories.js),
//     lastWorkingDate (experience: null = still working),
//     variant, effectiveDate, reason, note (termination)
//   }
export async function buildLetter(emp, opts = {}) {
  const company = toPdfText(opts.company || process.env.COMPANY_NAME || "Proton Effect Business Solutions");
  const kind = opts.kind === "termination" ? "termination" : "experience";
  const signatory = opts.signatory || {};

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  pdf.setTitle(`${kind === "termination" ? "Termination" : "Experience"} letter - ${toPdfText(emp.name)}`);
  pdf.setCreator(company);

  let page = pdf.addPage([W, H]);
  const left = MARGIN;
  const right = W - MARGIN;
  const textWidth = right - left;
  let y = 0;

  await drawLetterhead(pdf, page, font);

  // ---- date (right aligned) ----
  const letterDate = opts.letterDate
    ? formatLongDate(opts.letterDate)                                 // "YYYY-MM-DD" typed by HR
    : formatLongDate(new Date(), { timeZone: "Asia/Karachi" });       // today in Pakistan
  y = H - 128;
  page.drawText(letterDate, { x: right - font.widthOfTextAtSize(letterDate, SIZE), y, size: SIZE, font, color: BLACK });

  // ---- title (experience) or greeting (termination) ----
  if (kind === "experience") {
    const title = "TO WHOM IT MAY CONCERN";
    const tw = font.widthOfTextAtSize(title, 15);
    y = H - 172;
    page.drawText(title, { x: (W - tw) / 2, y, size: 15, font, color: BLACK });
    page.drawLine({ start: { x: (W - tw) / 2, y: y - 3 }, end: { x: (W + tw) / 2, y: y - 3 }, thickness: 0.9, color: BLACK });
    y -= 40;
  } else {
    y = H - 172;
    page.drawText(`Dear ${toPdfText(emp.name)},`, { x: left, y, size: SIZE, font, color: BLACK });
    y -= LEADING + GAP;
  }

  // ---- body ----
  const newPage = () => { page = pdf.addPage([W, H]); y = H - 60; };
  const need = (height) => { if (y - height < 60) newPage(); };

  const paragraphs = kind === "experience"
    ? experienceParagraphs(emp, company, opts.lastWorkingDate || null)
    : terminationParagraphs(company, opts);

  for (const p of paragraphs) {
    for (const line of wrapText(p, font, SIZE, textWidth)) {
      need(LEADING);
      page.drawText(line, { x: left, y, size: SIZE, font, color: BLACK });
      y -= LEADING;
    }
    y -= GAP;
  }

  // ---- closing: "Regards," + signature image + name + title ----
  need(125);
  y -= 14;
  page.drawText("Regards,", { x: left, y, size: SIZE, font, color: BLACK });

  const sigBase64 = SIGNATURES[signatory.id];
  let sigH = 30; // blank space when there is no signature image
  if (sigBase64) {
    const sig = await pdf.embedPng(Buffer.from(sigBase64, "base64"));
    sigH = 42;
    const sigW = (sigH * sig.width) / sig.height;
    page.drawImage(sig, { x: left - 2, y: y - 6 - sigH, width: sigW, height: sigH });
  }
  y -= 6 + sigH + 14;
  page.drawText(toPdfText(signatory.name || "HR Department"), { x: left, y, size: SIZE, font, color: BLACK });
  if (signatory.designation) {
    y -= 15;
    page.drawText(toPdfText(signatory.designation), { x: left, y, size: SIZE, font, color: BLACK });
  }

  return pdf.save();
}
