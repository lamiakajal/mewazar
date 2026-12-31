import { NextResponse } from "next/server";
import { getAccountUser } from "@/lib/account";
import { connectToDatabase } from "@/lib/mongodb";
import { sniffImage } from "@/lib/image-validate";
import { rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { isCloudinaryConfigured, uploadBuffer } from "@/lib/cloudinary";
import ImageAsset from "@/models/ImageAsset";

const MAX_BYTES = 1024 * 1024; // the browser shrinks profile photos to about 400px first

/** Uploads a profile photo. The address is saved with PATCH /api/account. */
export async function POST(req: Request) {
  const user = await getAccountUser();
  if (!user) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  if (!(await rateLimit(`avatar:${user.email}`, 10, 60 * 60 * 1000))) return tooManyRequests();

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No image received" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Photo is too large (1 MB maximum)" }, { status: 413 });

  const buffer = Buffer.from(await file.arrayBuffer());
  const contentType = sniffImage(buffer);
  if (!contentType) return NextResponse.json({ error: "Only JPG, PNG or WebP photos are allowed" }, { status: 400 });

  // With Cloudinary set up the checked photo is stored there, otherwise in the database as before
  if (isCloudinaryConfigured()) {
    try {
      return NextResponse.json({ url: await uploadBuffer(buffer, "avatars") }, { status: 201 });
    } catch (e) {
      console.error("Cloudinary upload failed:", e);
      return NextResponse.json({ error: "Could not store the photo. Please try again." }, { status: 502 });
    }
  }

  await connectToDatabase();
  const saved = await ImageAsset.create({ contentType, data: buffer, size: buffer.length });
  return NextResponse.json({ url: `/api/images/${saved._id.toString()}` }, { status: 201 });
}
