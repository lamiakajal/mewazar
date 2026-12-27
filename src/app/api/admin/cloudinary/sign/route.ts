import { NextResponse } from "next/server";
import { getStaffWith } from "@/lib/admin";
import { UPLOAD_FOLDERS, isCloudinaryConfigured, signUpload, type UploadKind } from "@/lib/cloudinary";

// Staff only. GET tells the uploader whether Cloudinary is set up; POST returns a signature for one upload.
async function authorize() {
  return getStaffWith(["products", "content"]);
}

export async function GET() {
  if (!(await authorize())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  return NextResponse.json({ configured: isCloudinaryConfigured() });
}

export async function POST(req: Request) {
  if (!(await authorize())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      { error: "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET on the server." },
      { status: 503 },
    );
  }
  const body = await req.json().catch(() => ({}));
  const kind = String(body?.kind ?? "products");
  if (!(kind in UPLOAD_FOLDERS)) return NextResponse.json({ error: "Unknown upload type" }, { status: 400 });
  return NextResponse.json(signUpload(kind as UploadKind));
}
