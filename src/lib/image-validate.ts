import { isOwnCloudinaryUrl } from "@/lib/cloudinary";

/** Identifies the real file type from its first bytes (never trust the filename or MIME type). */
export function sniffImage(buf: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (buf.length > 12 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.length > 12 && buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "image/webp";
  return null;
}

const LOCAL_UPLOAD = /^\/api\/images\/[a-f0-9]{24}$/;

/** Uploaded photos live at /api/images/<24 hex characters>, or in our own Cloudinary folders (see lib/cloudinary.ts). */
export const UPLOADED_IMAGE = {
  test: (src: string) => LOCAL_UPLOAD.test(src) || isOwnCloudinaryUrl(src),
};
