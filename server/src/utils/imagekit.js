import ImageKit from "@imagekit/nodejs";
import fs from "fs";
import path from "path";
import { ErrorHandler } from "./errorHandler.js";

if (!process.env.IMAGEKIT_PRIVATE_KEY) {
  console.warn("[ImageKit] Missing IMAGEKIT_PRIVATE_KEY in .env");
}

const imagekit = new ImageKit({
  privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
});

// Strip path separators from user-supplied filename to prevent path traversal
const sanitizeFilename = (name) =>
  path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "_");

// Uploads file to ImageKit or returns local URL based on STORAGE_TYPE env ('imagekit' | 'local')
export const uploadMedia = async (file) => {
  if (!file) return null;

  const storageType = (process.env.STORAGE_TYPE || "imagekit").toLowerCase();

  if (storageType === "imagekit") {
    try {
      const safeName = sanitizeFilename(file.originalname);

      const response = await imagekit.files.upload({
        file: fs.createReadStream(file.path),
        fileName: `${file.fieldname}_${Date.now()}_${safeName}`,
        useUniqueFileName: true,
        folder: "/instagram",
      });

      // Clean up temp file after upload
      fs.promises.unlink(file.path).catch((err) =>
        console.error("[ImageKit] Failed to clean up temp file:", err)
      );

      return response.url;
    } catch (error) {
      fs.promises.unlink(file.path).catch(() => {});
      throw new ErrorHandler(400, error.message || error);
    }
  } else {
    const host =
      process.env.MODE === "production"
        ? process.env.PRODUCTION
        : process.env.LOCALHOST || `http://localhost:${process.env.PORT || 8000}`;
    return `${host}/images/${file.filename}`;
  }
};

// Direct uploader — accepts a file path, returns the ImageKit URL
export const uploadImageKit = async (filePath) => {
  try {
    const response = await imagekit.files.upload({
      file: fs.createReadStream(filePath),
      fileName: `upload_${Date.now()}`,
      useUniqueFileName: true,
      folder: "/instagram",
    });

    return response.url;
  } catch (error) {
    throw new ErrorHandler(400, error.message || error);
  }
};

export default uploadMedia;
