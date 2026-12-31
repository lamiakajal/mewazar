import { v2 as cloudinary } from "cloudinary";

/**
 * Server-only Cloudinary helpers. CLOUDINARY_API_SECRET never leaves the server:
 * the browser only receives a short-lived signature for one upload.
 */
export const UPLOAD_FOLDERS = {
  products: "mewazar/products",
  categories: "mewazar/categories",
  content: "mewazar/content",
} as const;

export type UploadKind = keyof typeof UPLOAD_FOLDERS;

const ALLOWED_FORMATS = "jpg,jpeg,png,webp";

export function isCloudinaryConfigured() {
  return !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
}

export function signUpload(kind: UploadKind) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME as string;
  const apiKey = process.env.CLOUDINARY_API_KEY as string;
  const apiSecret = process.env.CLOUDINARY_API_SECRET as string;
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = UPLOAD_FOLDERS[kind];
  const params = { allowed_formats: ALLOWED_FORMATS, folder, timestamp };
  const signature = cloudinary.utils.api_sign_request(params, apiSecret);
  return { cloudName, apiKey, timestamp, folder, allowedFormats: ALLOWED_FORMATS, signature };
}
