// Who signs the letters. Every letter is signed by this person, with this signature image.
// The job title printed under the name can differ per letter type, as on the company's own letters:
// anything not listed in `designations` uses `designations.default`.
// Safe for the browser (no images here). The signature IMAGE is in lib/letterAssets.js (SIGNATURES, same id).
//
// To change who signs: change the name and titles here, and replace the PNG in lib/letterAssets.js.
export const SIGNATORY = {
  id: "bina-nadeem",
  name: "Bina Nadeem",
  designations: {
    default: "Lead Services and Operations",
    experience: "Senior Manager Operations and Customer Relations", // as on the company's experience letter
  },
};

// The job title for a letter type (see lib/letterTypes.js for the ids)
export const designationFor = (typeId) => SIGNATORY.designations[typeId] || SIGNATORY.designations.default;
