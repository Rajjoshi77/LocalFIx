// ── Upload storage abstraction ─────────────────────────────────────────
// If CLOUDINARY_* env vars are set, files are uploaded to Cloudinary (CDN URLs,
// survive redeploys — required on Render/free hosts where the disk is ephemeral).
// Otherwise files stay on local disk under /uploads (dev mode).

import { v2 as cloudinary } from "cloudinary";
import fs from "fs";

const configured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
);

if (configured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

export const isCloudStorage = () => configured;

/**
 * Store an uploaded file (multer puts it on disk first).
 * Returns the public URL to store in the DB.
 * Deletes the temp file after a successful cloud upload.
 */
export const saveUpload = async (file, folder = "globalfix") => {
  if (!configured) {
    // local dev: static /uploads already serves this path
    const sub = file.destination.includes("bookings") ? "bookings" : "";
    return `/uploads/${sub ? sub + "/" : ""}${file.filename}`;
  }

  try {
    const result = await cloudinary.uploader.upload(file.path, {
      folder: `${folder}/${file.destination.includes("bookings") ? "jobs" : "profiles"}`,
      resource_type: "image",
      transformation:
        file.destination.includes("bookings")
          ? [{ width: 1200, height: 1200, crop: "limit", quality: "auto", fetch_format: "auto" }]
          : [{ width: 400, height: 400, crop: "fill", gravity: "face", quality: "auto", fetch_format: "auto" }],
    });
    return result.secure_url;
  } catch (err) {
    console.error("Cloudinary upload failed, keeping local copy:", err.message);
    const sub = file.destination.includes("bookings") ? "bookings" : "";
    return `/uploads/${sub ? sub + "/" : ""}${file.filename}`;
  } finally {
    fs.unlink(file.path, () => {}); // best effort cleanup of the temp file
  }
};
