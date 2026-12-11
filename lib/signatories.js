// Who signs the letters. Every letter is signed by this person, with this signature image,
// and the same job title (as on the company's experience letter).
// Safe for the browser (no images here). The signature IMAGE is in lib/letterAssets.js (SIGNATURES, same id).
//
// To change who signs or the job title: edit it here (and replace the PNG in lib/letterAssets.js for a new person).
export const SIGNATORY = {
  id: "bina-nadeem",
  name: "Bina Nadeem",
  designation: "Senior Manager Operations and Customer Relations",
};

// The job title for a letter type. It is the same for every letter, so all letters look alike.
export const designationFor = () => SIGNATORY.designation;
