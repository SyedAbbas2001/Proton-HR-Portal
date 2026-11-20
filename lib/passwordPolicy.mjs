// One place for the password rules. Used by:
//  - the server (rejects weak passwords)
//  - the change-password form (live checklist)
//  - the seed script
export const MIN_LENGTH = 10;
const COMMON = ["password", "passw0rd", "12345678", "qwerty", "letmein", "welcome", "admin123", "iloveyou", "proton"];

// Each check has a label (shown in the form) and a message (returned by the server)
export function passwordChecks(pw = "", username = "") {
  const lower = pw.toLowerCase();
  const u = username.toLowerCase();
  return [
    { label: `At least ${MIN_LENGTH} characters`, message: `Password must be at least ${MIN_LENGTH} characters`, ok: pw.length >= MIN_LENGTH },
    { label: "Contains a letter and a number", message: "Password must contain at least one letter and one number", ok: /[A-Za-z]/.test(pw) && /\d/.test(pw) },
    { label: "Does not contain your username", message: "Password must not contain your username", ok: u.length < 3 || !lower.includes(u) },
    { label: "Not a common password", message: "That password is too common, please choose another", ok: !COMMON.some((c) => lower.includes(c)) },
  ];
}

// Returns an error message, or null if the password is acceptable
export function validatePassword(pw, { username = "" } = {}) {
  if (typeof pw !== "string") return "Password is required";
  // bcrypt only uses the first 72 bytes, so longer passwords would be silently cut
  if (Buffer.byteLength(pw, "utf8") > 72) return "Password must be at most 72 characters";
  const failed = passwordChecks(pw, username).find((c) => !c.ok);
  return failed ? failed.message : null;
}
