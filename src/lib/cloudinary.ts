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

/** Folders used when OUR server uploads a customer photo it has already checked (type, size, rate limit). */
const SERVER_FOLDERS = { avatars: "mewazar/avatars", reviews: "mewazar/reviews" } as const;
export type ServerUploadKind = keyof typeof SERVER_FOLDERS;

/**
 * Stores an already-validated image in Cloudinary and returns its https address.
 * Used by the customer photo routes, so the checks there (signed in, rate limit, real file type, size) still apply.
 */
export async function uploadBuffer(buffer: Buffer, kind: ServerUploadKind): Promise<string> {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return new Promise<string>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: SERVER_FOLDERS[kind], resource_type: "image", allowed_formats: ALLOWED_FORMATS.split(",") },
      (error, result) => (error || !result ? reject(error ?? new Error("Cloudinary returned no result")) : resolve(result.secure_url)),
    );
    stream.end(buffer);
  });
}

/** True only for photos that live in OUR Cloudinary account and one of OUR folders (never any other web address). */
export function isOwnCloudinaryUrl(src: string): boolean {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  if (!cloud || typeof src !== "string") return false;
  const escaped = cloud.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^https://res\\.cloudinary\\.com/${escaped}/image/upload/(?:v\\d+/)?mewazar/(?:avatars|reviews|products|categories|content)/[A-Za-z0-9_-]+\\.(?:jpg|jpeg|png|webp)$`).test(src);
}

/** "https://res.cloudinary.com/<cloud>/image/upload/v123/mewazar/reviews/abc.jpg" -> "mewazar/reviews/abc" (null if not ours). */
export function publicIdFromUrl(src: string): string | null {
  if (!isOwnCloudinaryUrl(src)) return null;
  const m = /\/image\/upload\/(?:v\d+\/)?(mewazar\/[^.]+)\.[a-z]+$/i.exec(src);
  return m ? m[1] : null;
}

/** Deletes one of our photos from Cloudinary. Best effort: a failure is logged and never blocks the admin or customer action. */
export async function destroyOwnImage(src: string): Promise<void> {
  const publicId = publicIdFromUrl(src);
  if (!publicId || !isCloudinaryConfigured()) return;
  try {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    await cloudinary.uploader.destroy(publicId, { resource_type: "image", invalidate: true });
  } catch (e) {
    console.error("Could not delete a Cloudinary image:", e);
  }
}
