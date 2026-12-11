// ============================================================================
// ALL LETTER TYPES: the fields HR fills in, and the wording of each letter.
// The letter dialog builds its form from `fields`, and the server builds the PDF with `build`.
// To add a new letter type, add one entry to LETTER_TYPES below (copy a similar one).
// Safe for the browser: no images or PDF code here.
// ============================================================================
import { formatLongDate, getDuration, formatDuration } from "./duration.js";
import { toPdfText } from "./pdfText.js";

const VERIFY_EMAIL = "bina.n@protoneffect.com"; // printed in the employment (bank) letter

export const LETTER_GROUPS = ["Employment", "Joining", "Discipline"];

// ---------------------------------------------------------------- small helpers
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const numberWord = (n) => WORDS[n] ?? String(n);

const iso = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");
const longDate = (d, ordinal = false) => formatLongDate(d, { ordinal });
const monthDay = (d) => formatLongDate(d, { ordinal: true }).replace(/,\s*\d{4}$/, ""); // "July 15th"
const money = (v) => Number(String(v).replace(/\D/g, "")).toLocaleString("en-US");   // 120000 -> "120,000"
const firstName = (name) => toPdfText(name).trim().split(/\s+/)[0] || "";

// Adds months to a "YYYY-MM-DD" date (Jan 31 + 1 month = Feb 28, never March)
function addMonths(isoDate, n) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.toISOString().slice(0, 10);
}

// "as a Developer", "as an SEO Executive", "as an HR Manager", "as a Unit Lead"
export function withArticle(title) {
  const first = title.trim().split(/\s+/)[0] || "";
  const isAcronym = first.length > 1 && first === first.toUpperCase() && /^[A-Z]+$/.test(first);
  const vowelSound = isAcronym ? /^[AEFHILMNORSX]/.test(first) : /^[aeiou]/i.test(first) && !/^(uni|use|usu|uti|eu|one)/i.test(first);
  return `${vowelSound ? "an" : "a"} ${title}`;
}

// Text typed by HR in a big box: a blank line starts a new paragraph
const paragraphsFrom = (text) =>
  toPdfText(text || "").split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);

// Every letter uses the experience letter's template: the same header, a centered underlined title,
// the same closing and signature block. Only the title text and the paragraphs differ.
const TITLE = (text) => ({ text, align: "center", underline: true, size: 15, bold: false });

// Reusable fields -------------------------------------------------------------
const VARIANT = {
  key: "variant", type: "choice", label: "Wording",
  options: [
    { value: "general", label: "General", hint: "Standard wording, no specific reason is given." },
    { value: "reason", label: "With a reason", hint: "You write the reason, it is printed on the letter." },
  ],
};
const reasonField = (label = "Reason") => ({
  key: "reason", type: "textarea", label, required: true, rows: 5, maxLength: 1500,
  placeholder: "Write the reason here",
  hint: "Printed as written. Leave a blank line to start a new paragraph.",
  showIf: (v) => v.variant === "reason",
});

// ================================================================ the letter types
// Each type:
//   id, group, label, description
//   needsActive : warn when the employee has already left
//   fields      : [{ key, type, label, required, hint, placeholder, options, showIf, maxLength, rows, dateMin, dateMax }]
//                 types: date | text | textarea | money | select | choice (two cards) | checkbox
//   defaults(emp, today) -> starting values of the fields
//   callout(v, emp) -> optional info line shown under the fields
//   validate(v, emp) -> error message or null
//   statusOffer(v, emp, today) -> { status, date, label } (a checkbox that also changes the employee's status)
//                                 or { note } (a note when that is not possible yet) or null
//   build({ emp, v, company }) -> what to print:
//     { docTitle, heading, greeting, paragraphs, closing }    (every letter has the same template)
//     paragraphs can contain **bold** words
export const LETTER_TYPES = [
  // ------------------------------------------------------------ EXPERIENCE
  {
    id: "experience",
    group: "Employment",
    label: "Experience letter",
    description: "Confirms the employment and the role. For someone still working here, or someone who has left.",
    fields: [
      {
        key: "period", type: "choice", label: "The employee is",
        options: [
          { value: "current", label: "Currently working", hint: "Says the employee is still employed." },
          { value: "left", label: "Has left the company", hint: "Shows the joining and last working dates." },
        ],
      },
      { key: "lastWorkingDate", type: "date", label: "Last working date", required: true, dateMin: "joining", dateMax: "today", showIf: (v) => v.period === "left" },
    ],
    defaults: (emp) => ({
      period: emp.status !== "active" ? "left" : "current",
      lastWorkingDate: emp.status !== "active" ? iso(emp.lastWorkingDate) : "",
    }),
    callout: (v, emp) =>
      v.period === "left" && v.lastWorkingDate && v.lastWorkingDate >= iso(emp.joiningDate)
        ? `Total service: ${formatDuration(getDuration(emp.joiningDate, v.lastWorkingDate))}` : null,
    statusOffer: (v, emp) =>
      emp.status === "active" && v.period === "left" && v.lastWorkingDate
        ? { status: "resigned", date: v.lastWorkingDate, label: `Also save this as ${emp.name}'s last working date and mark them as resigned` }
        : null,
    build: ({ emp, v, company }) => {
      const name = toPdfText(emp.name);
      const role = emp.designation ? ` as ${withArticle(toPdfText(emp.designation))}` : "";
      const joined = longDate(emp.joiningDate, true);
      const left = v.period === "left";
      return {
        docTitle: `Experience letter - ${name}`,
        heading: TITLE("TO WHOM IT MAY CONCERN"),
        paragraphs: [
          left
            ? `This is to certify that ${name} was employed with ${company} from ${joined} to ${longDate(v.lastWorkingDate, true)}${role}, a total period of ${formatDuration(getDuration(emp.joiningDate, v.lastWorkingDate))}.`
            : `This is to certify that ${name} has been employed with ${company} since ${joined}, and is currently working with us${role}.`,
          left
            ? `${name} consistently demonstrated professionalism, dedication, and a strong work ethic. Their performance was satisfactory, and they contributed positively to the team and organizational goals.`
            : `${name} has consistently demonstrated professionalism, dedication, and a strong work ethic. Their performance has been satisfactory, and they have contributed positively to the team and organizational goals.`,
          "This letter is being issued at the request of the employee for their personal/professional use.",
          `We wish ${name} continued success in their career.`,
        ],
        closing: "Regards,",
      };
    },
  },

  // ------------------------------------------------------------ EMPLOYMENT (BANK) LETTER
  {
    id: "employment",
    group: "Employment",
    label: "Employment letter (bank / verification)",
    description: "Confirms current employment and salary, for example for a bank.",
    needsActive: true,
    fields: [
      { key: "salary", type: "money", label: "Current monthly salary (PKR)", required: true },
      { key: "employmentType", type: "select", label: "Employment type", options: [{ value: "full-time", label: "Full-time" }, { value: "part-time", label: "Part-time" }] },
      { key: "purpose", type: "text", label: "Issued for", required: true, maxLength: 80, hint: 'Printed as: "issued upon the employee\'s request for ..."' },
      { key: "includeCnic", type: "checkbox", label: "Include the CNIC number in the letter", showIf: (v, emp) => Boolean(emp.cnic) },
    ],
    defaults: () => ({ salary: "", employmentType: "full-time", purpose: "banking purposes", includeCnic: true }),
    build: ({ emp, v, company }) => {
      const name = toPdfText(emp.name);
      const cnic = v.includeCnic && emp.cnic ? `, holding CNIC number ${toPdfText(emp.cnic)},` : "";
      const role = emp.designation ? ` as ${withArticle(toPdfText(emp.designation))}` : "";
      const dept = emp.department ? ` in the ${toPdfText(emp.department)} Department` : "";
      return {
        docTitle: `Employment letter - ${name}`,
        heading: TITLE("TO WHOM IT MAY CONCERN"),
        paragraphs: [
          `This is to certify that ${name}${cnic} is currently employed with ${company}${role}${dept} since ${longDate(emp.joiningDate)}.`,
          `They are a ${v.employmentType === "part-time" ? "part-time" : "full-time"} employee with our organization. As per our records, their current monthly salary is PKR ${money(v.salary)}, along with applicable benefits as per company policy. Their employment with us is ongoing and in good standing.`,
          `This letter has been issued upon the employee's request for ${toPdfText(v.purpose)}.`,
          `If you require any further information or verification, please feel free to contact us at ${VERIFY_EMAIL}.`,
        ],
        closing: "Regards,",
      };
    },
  },

  // ------------------------------------------------------------ CONFIRMATION
  {
    id: "confirmation",
    group: "Employment",
    label: "Confirmation letter (after probation)",
    description: "Confirms the employment after the probation period. Can include a new salary.",
    needsActive: true,
    fields: [
      { key: "effectiveDate", type: "date", label: "Confirmed with effect from", required: true },
      { key: "newSalary", type: "money", label: "New monthly salary (PKR), optional", hint: "Leave empty if the salary does not change." },
    ],
    defaults: (emp, today) => ({ effectiveDate: today, newSalary: "" }),
    build: ({ emp, v, company }) => {
      const date = longDate(v.effectiveDate, true);
      const position = emp.designation ? ` as ${toPdfText(emp.designation)}` : "";
      return {
        docTitle: `Confirmation letter - ${toPdfText(emp.name)}`,
        heading: TITLE("CONFIRMATION LETTER"),
        greeting: { text: `Dear ${firstName(emp.name)},` },
        paragraphs: [
          "**Congratulations!**",
          `This is to inform you that you have completed your probationary period with ${company}. As a result, your employment with us is confirmed, effective ${date}.`,
          v.newSalary
            ? `Your position${position} will remain unchanged, and there are no alterations to your terms of employment, except for your salary increase. Your new salary will be PKR ${money(v.newSalary)}/- effective ${date}.`
            : `Your position${position} will remain unchanged, and there are no alterations to your terms of employment.`,
          "We look forward to your continued contributions and success within the team.",
        ],
        closing: "Regards,",
      };
    },
  },

  // ------------------------------------------------------------ PROBATION EXTENSION
  {
    id: "probation_extension",
    group: "Employment",
    label: "Probation extension letter",
    description: "Tells the employee that the probation period is extended, and when the review will be.",
    needsActive: true,
    fields: [
      { key: "originalEnd", type: "date", label: "Probation was scheduled to end on", required: true },
      { key: "months", type: "select", label: "Extended by", options: Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: i === 0 ? "1 month" : `${i + 1} months` })) },
      { key: "reviewDate", type: "date", label: "Review date, optional", hint: "Leave empty to use the end date plus the extension." },
      VARIANT,
      reasonField("Reason for the extension"),
    ],
    defaults: () => ({ originalEnd: "", months: "1", reviewDate: "", variant: "general", reason: "" }),
    callout: (v) => (v.originalEnd && !v.reviewDate ? `Review date on the letter: ${longDate(addMonths(v.originalEnd, Number(v.months)))}` : null),
    validate: (v) => (v.reviewDate && v.reviewDate < v.originalEnd ? "The review date cannot be before the original end date" : null),
    build: ({ emp, v }) => {
      const n = Number(v.months) || 1;
      const review = v.reviewDate || addMonths(v.originalEnd, n);
      const extended = n === 1 ? "an additional month" : `${numberWord(n)} additional months`;
      return {
        docTitle: `Probation extension letter - ${toPdfText(emp.name)}`,
        heading: TITLE("PROBATION EXTENSION LETTER"),
        greeting: { text: `Dear ${firstName(emp.name)},` },
        paragraphs: [
          `We hope this letter finds you well. We are writing to inform you that your probation period, which was scheduled to end on ${longDate(v.originalEnd)}, has been extended by ${extended}.`,
          ...(v.variant === "reason" ? paragraphsFrom(v.reason) : []),
          `Your performance and progress will be reviewed on ${longDate(review)}, at which time a final decision regarding your probation status will be made.`,
          "Please continue to work closely with your team and management during this period. Should you require any assistance or have any concerns, feel free to reach out.",
          "We appreciate your hard work and commitment.",
        ],
        closing: "Regards,",
      };
    },
  },

  // ------------------------------------------------------------ SALARY INCREMENT
  {
    id: "salary_increment",
    group: "Employment",
    label: "Salary increment letter",
    description: "Informs the employee about a salary increase and the date it starts.",
    needsActive: true,
    fields: [
      { key: "effectiveDate", type: "date", label: "Effective from", required: true },
      { key: "salary", type: "money", label: "New gross salary (PKR)", required: true },
      { key: "period", type: "select", label: "That salary is", options: [{ value: "monthly", label: "Monthly" }, { value: "annual", label: "Annual" }] },
    ],
    defaults: (emp, today) => ({ effectiveDate: today, salary: "", period: "monthly" }),
    build: ({ emp, v, company }) => ({
      docTitle: `Salary increment letter - ${toPdfText(emp.name)}`,
      heading: TITLE("SALARY INCREMENT LETTER"),
      greeting: { text: `Dear ${firstName(emp.name)},` },
      paragraphs: [
        `We are pleased to inform you that, following a recent performance review, we are granting you a salary increment with effect from ${longDate(v.effectiveDate)}, your new ${v.period === "annual" ? "annual" : "monthly"} gross salary will be Rs. ${money(v.salary)}/-. This adjustment reflects our appreciation for your dedication and outstanding contributions to ${company}.`,
        "Your skills and expertise are valuable to our team, and we look forward to your continued success with us. If you have any questions, feel free to reach out to your concerned HR Department.",
        "Congratulations on your well-deserved salary increment.",
      ],
      closing: "Regards,",
    }),
  },

  // ------------------------------------------------------------ OFFER
  {
    id: "offer",
    group: "Joining",
    label: "Offer letter",
    description: "Offers a position to a new hire. Add the candidate as an employee first (use the tentative joining date).",
    fields: [
      { key: "position", type: "text", label: "Position", required: true, maxLength: 80 },
      { key: "grade", type: "text", label: "Grade, optional", maxLength: 20 },
      { key: "joiningDate", type: "date", label: "Tentative date of joining", required: true },
      { key: "arrangement", type: "text", label: "Work arrangement", required: true, maxLength: 100, hint: 'Printed as: "you will be expected to ..."' },
      { key: "probationMonths", type: "select", label: "Probation period", options: [{ value: "0", label: "No probation" }, { value: "1", label: "1 month" }, { value: "2", label: "2 months" }, { value: "3", label: "3 months" }, { value: "6", label: "6 months" }] },
      { key: "salary", type: "money", label: "Starting basic salary per month (PKR)", required: true },
    ],
    defaults: (emp) => ({ position: emp.designation || "", grade: "", joiningDate: iso(emp.joiningDate), arrangement: "work from home 6 days a week", probationMonths: "3", salary: "" }),
    build: ({ emp, v, company }) => {
      const months = Number(v.probationMonths) || 0;
      const probation = months
        ? ` ${months === 1 ? "The first month" : `First ${numberWord(months)} months`}${months === 1 ? " will be your probationary period." : ", you will be expected to serve your probationary period."}`
        : "";
      return {
        docTitle: `Offer letter - ${toPdfText(emp.name)}`,
        heading: TITLE("OFFER LETTER"),
        greeting: { text: `Dear ${toPdfText(emp.name)},` },
        paragraphs: [
          `We are excited to offer you the position of **${toPdfText(v.position)}** at ${company}${v.grade ? ` at grade ${toPdfText(v.grade)}` : ""}.`,
          `Your tentative date of joining will be **${longDate(v.joiningDate)}**, and you will be expected to ${toPdfText(v.arrangement)} (time schedule to be discussed and assigned to you).${probation}`,
          `You will receive a starting basic salary of PKR **${money(v.salary)}** per month.${months ? " You will potentially get on permanent payroll after a performance review of your probation months." : ""}`,
          "Bonuses and incentives, if any, are announced calculated based on year-end results, and announced and paid off in the first quarter of the next calendar year. Any employee will be eligible for incentive/bonus only after the employment of complete 1 year.",
          "Policies related to benefits, leaves, notice requirements etc. will be communicated during the orientation once you come on board.",
          `You will also be required to sign off on a standard non-disclosure agreement. You are requested to notify through an official resignation letter with a one-month notice period [to be served for transition process for next employee] in case you want to quit at any point or time of the year also ${company} is free to dismiss their employees at any point or time of the year with/without prior notice of one month.`,
          "If you have any queries, please feel free to reply by call or email. We are excited to have you on our team and we look forward to working with you.",
        ],
        closing: "Regards,",
      };
    },
  },

  // ------------------------------------------------------------ INTERNSHIP
  {
    id: "internship",
    group: "Joining",
    label: "Internship certificate",
    description: "Certifies that the person completed an internship, with the dates and the department.",
    fields: [
      { key: "startDate", type: "date", label: "Internship started on", required: true },
      { key: "endDate", type: "date", label: "Internship ended on", required: true },
      { key: "department", type: "text", label: "Department, optional", maxLength: 80 },
    ],
    defaults: (emp, today) => ({ startDate: iso(emp.joiningDate), endDate: emp.status !== "active" ? iso(emp.lastWorkingDate) : today, department: emp.department || "" }),
    validate: (v) => (v.endDate < v.startDate ? "The end date cannot be before the start date" : null),
    build: ({ emp, v, company }) => {
      const sameYear = v.startDate.slice(0, 4) === v.endDate.slice(0, 4);
      const range = `${sameYear ? monthDay(v.startDate) : longDate(v.startDate, true)} till ${longDate(v.endDate, true)}`;
      return {
        docTitle: `Internship certificate - ${toPdfText(emp.name)}`,
        heading: TITLE("INTERNSHIP CERTIFICATE"),
        paragraphs: [
          `This is to certify that **${toPdfText(emp.name)}** has completed an internship with **${company}** from **${range}**.`,
          v.department
            ? `During this period, they were assigned to the **${toPdfText(v.department)}** department and carried out tasks and responsibilities as directed by the team manager.`
            : "During this period, they carried out tasks and responsibilities as directed by the team manager.",
          "We confirm their participation in the internship program.",
        ],
        closing: "Regards,",
      };
    },
  },

  // ------------------------------------------------------------ WARNING
  {
    id: "warning",
    group: "Discipline",
    label: "Warning letter",
    description: "A formal warning about work performance or conduct. Choose standard wording, or write the details yourself.",
    needsActive: true,
    fields: [
      { key: "level", type: "select", label: "Warning level", options: [{ value: "warning", label: "Warning" }, { value: "final", label: "Final warning" }] },
      { ...VARIANT, label: "Wording" },
      reasonField("Details of the issue"),
    ],
    defaults: () => ({ level: "warning", variant: "general", reason: "" }),
    build: ({ emp, v }) => {
      const final = v.level === "final";
      return {
        docTitle: `Warning letter - ${toPdfText(emp.name)}`,
        heading: TITLE(final ? "FINAL WARNING LETTER" : "WARNING LETTER"),
        greeting: { text: `Dear ${toPdfText(emp.name)},` },
        paragraphs: [
          final
            ? "This letter serves as a final warning regarding your work performance and conduct, despite prior verbal and written feedback, guidance, and opportunities provided to address these concerns."
            : "This letter serves as a formal warning regarding your work performance and conduct.",
          ...(v.variant === "reason" ? paragraphsFrom(v.reason) : []),
          final
            ? "You are hereby advised to demonstrate immediate and sustained improvement in your performance. Any further recurrence of such issues or non-compliance will leave the company with no option but to take strict disciplinary action, which may include termination of employment."
            : "You are hereby advised to demonstrate immediate and sustained improvement in your performance. Any recurrence of such issues may result in further disciplinary action.",
          "We encourage you to treat this warning with the seriousness it warrants and to seek clarification or support from your reporting manager whenever required to avoid further issues.",
          "Please acknowledge receipt of this letter and treat this matter with utmost priority.",
        ],
        closing: "Regards,",
      };
    },
  },

  // ------------------------------------------------------------ TERMINATION
  {
    id: "termination",
    group: "Discipline",
    label: "Termination letter",
    description: "Formal notice that the employment is ending. Choose standard wording, or write the reason yourself.",
    fields: [
      VARIANT,
      { key: "effectiveDate", type: "date", label: "Effective date of termination", required: true, dateMin: "joining", hint: 'Can be a future date. It is printed as "effective ..." on the letter.' },
      reasonField("Reason"),
      { key: "note", type: "textarea", label: "Additional note (optional)", rows: 3, maxLength: 800, placeholder: "Anything else to add before the closing line", hint: "Added as an extra paragraph before the closing line." },
    ],
    defaults: (emp, today) => ({ variant: "general", effectiveDate: emp.status === "terminated" && emp.lastWorkingDate ? iso(emp.lastWorkingDate) : today, reason: "", note: "" }),
    statusOffer: (v, emp, today) => {
      if (emp.status !== "active" || !v.effectiveDate) return null;
      return v.effectiveDate <= today
        ? { status: "terminated", date: v.effectiveDate, label: `Also record this as ${emp.name}'s last working date and mark them as terminated` }
        : { note: "The employee's status can be changed once the effective date has come (use Mark as terminated on the Employees page then)." };
    },
    build: ({ emp, v, company }) => ({
      docTitle: `Termination letter - ${toPdfText(emp.name)}`,
      heading: TITLE("TERMINATION LETTER"),
      greeting: { text: `Dear ${toPdfText(emp.name)},` },
      paragraphs: [
        `This letter serves as formal notice of the termination of your employment with ${company}, effective ${longDate(v.effectiveDate)}.`,
        ...(v.variant === "reason"
          ? [...paragraphsFrom(v.reason), "Therefore, management has decided to terminate your employment."]
          : ["Management has decided to end your employment with the company. Please return all company property and complete the clearance formalities with the HR department."]),
        ...paragraphsFrom(v.note),
        "We wish you success in your future endeavours.",
      ],
      closing: "Regards,",
    }),
  },
];

export const getLetterType = (id) => LETTER_TYPES.find((t) => t.id === id);

// ================================================================ helpers shared by the dialog and the server
const TEXT_LIKE = ["text", "textarea"];

// The fields that are visible for the current values
export const visibleFields = (def, values, emp) => def.fields.filter((f) => !f.showIf || f.showIf(values, emp));

// Starting values for a letter type
export function defaultValues(def, emp, today) {
  const base = def.defaults(emp, today);
  const values = {};
  for (const f of def.fields) {
    const dflt = base[f.key];
    values[f.key] = dflt !== undefined ? dflt : f.type === "checkbox" ? false : f.type === "select" || f.type === "choice" ? f.options[0].value : "";
  }
  return values;
}

// Turns what was typed/sent into clean values, and checks them.
// Returns { values } or { error }. Used by the dialog (before sending) and by the server (always).
export function cleanValues(def, raw = {}, emp, today = "") {
  // a field that was not sent at all gets its starting value (the dialog always sends everything)
  const start = defaultValues(def, emp || {}, today);
  raw = { ...start, ...Object.fromEntries(Object.entries(raw || {}).filter(([, val]) => val !== undefined)) };
  const v = {};
  for (const f of def.fields) {
    let x = raw[f.key];
    if (f.type === "checkbox") x = x === true || x === "true";
    else if (f.type === "money") x = String(x ?? "").replace(/\D/g, "").slice(0, 9);
    else if (TEXT_LIKE.includes(f.type)) x = String(x ?? "").replace(/\*\*/g, "").trim().slice(0, f.maxLength || (f.type === "textarea" ? 1500 : 150));
    else x = String(x ?? "").trim();
    v[f.key] = x;
  }

  for (const f of def.fields) {
    if (f.showIf && !f.showIf(v, emp)) { v[f.key] = f.type === "checkbox" ? false : ""; continue; }
    const x = v[f.key];
    if (f.required && (x === "" || x === undefined)) return { error: `Please fill in "${f.label}"` };
    if (f.type === "date" && x) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(x) || Number.isNaN(new Date(x).getTime())) return { error: `"${f.label}" is not a valid date` };
      if (f.dateMin === "joining" && emp && x < iso(emp.joiningDate)) return { error: `"${f.label}" cannot be before the joining date` };
      if (f.dateMax === "today" && today && x > today) return { error: `"${f.label}" cannot be in the future` };
    }
    if (f.type === "money" && f.required && Number(x) <= 0) return { error: `"${f.label}" must be more than zero` };
    if ((f.type === "select" || f.type === "choice") && !f.options.some((o) => o.value === x)) return { error: `"${f.label}" has an invalid choice` };
  }
  const problem = def.validate?.(v, emp);
  return problem ? { error: problem } : { values: v };
}
