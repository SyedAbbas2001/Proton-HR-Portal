// The standard PDF fonts can only print basic Latin letters (no Urdu/Arabic). These helpers turn text into
// something they can print, and tell the user what would be lost. Safe to import in the browser too.

// Text ready to print: curly quotes and long dashes become plain ones, accents are dropped (é -> e),
// anything else that can't be printed is removed. New lines are kept.
export function toPdfText(s = "") {
  return mapPunctuation(s)
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E\n\t]/g, "");
}

// The characters that would be LOST when printing (e.g. Urdu letters). Empty list = all good.
export function unprintableChars(s = "") {
  const mapped = mapPunctuation(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return [...new Set([...mapped].filter((c) => !/[\x20-\x7E\n\t]/.test(c)))];
}

function mapPunctuation(s) {
  return String(s)
    .replace(/\r\n?/g, "\n")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u2022/g, "-")
    .replace(/\u00A0/g, " ");
}
