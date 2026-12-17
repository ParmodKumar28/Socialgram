import multer from "multer";
import crypto from "crypto";
import fs from "fs";
import { ErrorHandler } from "../utils/errorHandler.js";

const uploadDir = "./upload/images";
fs.mkdirSync(uploadDir, { recursive: true });

// so an upload cannot be served back as HTML or script
const EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "video/mp4": ".mp4",
  "video/quicktime": ".mov",
};

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    cb(null, `${file.fieldname}_${crypto.randomUUID()}${EXTENSIONS[file.mimetype]}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (Object.hasOwn(EXTENSIONS, file.mimetype)) return cb(null, true);
  cb(new ErrorHandler(400, "Only images (JPEG, PNG, GIF) and videos (MP4, MOV) are allowed!"));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 },
});

export default upload;
