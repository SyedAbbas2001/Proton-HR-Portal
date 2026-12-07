import { MAX_FILE_BYTES } from "./documentTypes";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Re-draws an image smaller and saves it as JPEG
async function shrink(file, maxSide, quality) {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error("this image could not be read");
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; // PNGs with transparent areas would turn black as JPEG
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  if (!blob) throw new Error("this image could not be converted");
  return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
}

// Checks a picked file and, for big photos, makes it smaller before upload.
// Returns the File to upload, or throws an Error with a message for the user.
export async function prepareFile(file) {
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  const isImage = IMAGE_TYPES.includes(file.type);

  if (!isPdf && !isImage) throw new Error("only PDF, JPG, PNG or WEBP files are allowed");

  if (isPdf) {
    if (file.size > MAX_FILE_BYTES) throw new Error("this PDF is larger than 4 MB. Compress it, or upload photos of the pages instead");
    return file;
  }

  if (file.size <= 900 * 1024) return file; // already small enough

  // Phone cameras make 3-8 MB photos. 2200 px on the long side is plenty to read a CNIC or a degree.
  let out = await shrink(file, 2200, 0.82);
  if (out.size > MAX_FILE_BYTES) out = await shrink(file, 1600, 0.65);
  if (out.size > MAX_FILE_BYTES) throw new Error("this image is still larger than 4 MB after shrinking");
  return out.size < file.size ? out : file;
}

// Makes a tiny JPEG preview (about 5-10 KB, as a data URL) of an image file.
// It is saved next to the document so the profile can show thumbnails without loading full images.
// Returns "" if the picture can't be read: the thumbnail is optional.
export async function makeThumb(file) {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 200 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.7);
  } catch {
    return "";
  }
}
