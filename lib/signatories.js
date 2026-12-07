// Who signs the letters. Every letter is signed by this person, with this signature image.
// The job title printed under the name depends on the letter, exactly as on the company's own letters.
// Safe for the browser (no images here). The signature IMAGE is in lib/letterAssets.js (SIGNATURES, same id).
//
// To change who signs: change the name and titles here, and replace the PNG in lib/letterAssets.js.
export const SIGNATORY = {
  id: "bina-nadeem",
  name: "Bina Nadeem",
  designations: {
    experience: "Senior Manager Operations and Customer Relations",
    termination: "Lead Services and Operations",
  },
};
