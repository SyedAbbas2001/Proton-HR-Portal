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
