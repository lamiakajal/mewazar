import { NextResponse } from "next/server";
import { getStaffWith } from "@/lib/admin";
import { connectToDatabase } from "@/lib/mongodb";
import ImageAsset from "@/models/ImageAsset";
import { sniffImage } from "@/lib/image-validate";

const MAX_BYTES = 3 * 1024 * 1024; // the admin form shrinks photos to about 1200px first

export async function POST(req: Request) {
  if (!(await getStaffWith(["products", "content"]))) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No image received" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Image is too large (3 MB maximum)" }, { status: 413 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const contentType = sniffImage(buffer);
  if (!contentType) {
    return NextResponse.json({ error: "Only JPG, PNG or WebP images are allowed" }, { status: 400 });
  }

  await connectToDatabase();
  const saved = await ImageAsset.create({ contentType, data: buffer, size: buffer.length });
  return NextResponse.json({ url: `/api/images/${saved._id.toString()}` }, { status: 201 });
}
