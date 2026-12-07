// Years and months between the joining date and an end date.
// UTC is used so timezones can't shift the day by one.
export function getDuration(joiningDate, endDate = new Date()) {
  const start = new Date(joiningDate);
  const end = new Date(endDate);

  let years = end.getUTCFullYear() - start.getUTCFullYear();
  let months = end.getUTCMonth() - start.getUTCMonth();

  if (end.getUTCDate() < start.getUTCDate()) months--; // the month isn't complete yet
  if (months < 0) {
    years--;
    months += 12;
  }
  if (years < 0) return { years: 0, months: 0 };
  return { years, months };
}

export function formatDuration({ years, months }) {
  const parts = [];
  if (years) parts.push(`${years} ${years === 1 ? "year" : "years"}`);
  if (months) parts.push(`${months} ${months === 1 ? "month" : "months"}`);
  if (parts.length === 0) return "less than a month";
  return parts.join(" and ");
}

export function formatDate(date, timeZone = "UTC") {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone,
  });
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const ordinal = (n) => {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  return `${n}${{ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th"}`;
};

// "November 22, 2025"  or, with { ordinal: true }, "February 1st, 2025" (the style used on the company letters)
// A "YYYY-MM-DD" string or a Date. timeZone "UTC" keeps stored dates from shifting by a day.
export function formatLongDate(date, { ordinal: withOrdinal = false, timeZone = "UTC" } = {}) {
  const d = new Date(date);
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "numeric", day: "numeric" })
    .formatToParts(d)
    .reduce((acc, p) => ({ ...acc, [p.type]: Number(p.value) }), {});
  return `${MONTHS[parts.month - 1]} ${withOrdinal ? ordinal(parts.day) : parts.day}, ${parts.year}`;
}
