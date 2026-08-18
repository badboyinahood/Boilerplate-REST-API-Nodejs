import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { mkdirSync } from "node:fs";
import { unlink } from "node:fs/promises";
import path from "node:path";

const uploadDirectory = path.resolve("uploads");

mkdirSync(uploadDirectory, { recursive: true });

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const upload = multer({
  dest: uploadDirectory,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!file.mimetype.startsWith("image/")) {
      callback(new Error("Only image files are allowed"));
      return;
    }

    callback(null, true);
  },
});

export async function uploadAnnouncementImage(filePath: string) {
  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder: "announcements",
      resource_type: "image",
    });

    return result.secure_url;
  } finally {
    await removeTemporaryFile(filePath);
  }
}

export async function removeTemporaryFile(filePath: string) {
  try {
    await unlink(filePath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }
  }
}
