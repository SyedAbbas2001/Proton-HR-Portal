import mongoose from "mongoose";

// Fields the add/edit form is allowed to change.
// (Status and last working date are NOT here on purpose: they are set when
// an experience letter is generated, or when someone is marked active again.)
const FIELDS = [
  "name", "email", "phone", "cnic", "designation",
  "department", "address", "joiningDate",
];

// Cleans the data coming from the form:
// - keeps only allowed fields (nothing extra reaches the database)
// - turns empty strings into null
export function cleanEmployee(body = {}) {
  const out = {};
  for (const f of FIELDS) {
    const v = typeof body[f] === "string" ? body[f].trim() : body[f];
    out[f] = v === "" || v === undefined ? null : v;
  }
  const ec = body.emergencyContact || {};
  out.emergencyContact = {
    name: (ec.name || "").trim(),
    relation: (ec.relation || "").trim(),
    phone: (ec.phone || "").trim(),
  };
  return out;
}

// Returns an error message if the joining date is invalid, otherwise null
export function checkJoiningDate(data) {
  if (data.joiningDate && Number.isNaN(new Date(data.joiningDate).getTime())) {
    return "Joining date is not valid";
  }
  return null;
}

export const isValidId = (id) => mongoose.isValidObjectId(id);
