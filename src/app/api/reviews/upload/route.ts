import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { sniffImage } from "@/lib/image-validate";
import { rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { isCloudinaryConfigured, uploadBuffer } from "@/lib/cloudinary";
import ImageAsset from "@/models/ImageAsset";

const MAX_BYTES = 1.5 * 1024 * 1024; // the browser shrinks review photos to about 1000px first

/** A signed-in customer uploads one photo for a review. The review itself is moderated before it shows. */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const who = (session?.user as { id?: string } | undefined)?.id || session?.user?.email;
  if (!who) {
    return NextResponse.json({ error: "Please sign in to add photos" }, { status: 401 });
  }
  if (!(await rateLimit(`review-photo:${who}`, 12, 60 * 60 * 1000))) return tooManyRequests();

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No image received" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Photo is too large (1.5 MB maximum)" }, { status: 413 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const contentType = sniffImage(buffer);
  if (!contentType) {
    return NextResponse.json({ error: "Only JPG, PNG or WebP photos are allowed" }, { status: 400 });
  }

  // With Cloudinary set up the checked photo is stored there, otherwise in the database as before
  if (isCloudinaryConfigured()) {
    try {
      return NextResponse.json({ url: await uploadBuffer(buffer, "reviews") }, { status: 201 });
    } catch (e) {
      console.error("Cloudinary upload failed:", e);
      return NextResponse.json({ error: "Could not store the photo. Please try again." }, { status: 502 });
    }
  }

  await connectToDatabase();
  const saved = await ImageAsset.create({ contentType, data: buffer, size: buffer.length });
  return NextResponse.json({ url: `/api/images/${saved._id.toString()}` }, { status: 201 });
}
