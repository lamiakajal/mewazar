import { NextResponse } from "next/server";
import { getAccountUser } from "@/lib/account";
import { sanitizeAddresses, sanitizeProfile } from "@/lib/account-input";
import { deleteUnusedUploads } from "@/lib/image-cleanup";
import { UPLOADED_IMAGE } from "@/lib/image-validate";

const toPublic = (u: {
  name: string;
  email: string;
  phone?: string;
  gender?: string;
  dateOfBirth?: Date;
  image?: string;
  provider: string;
  password?: string;
  coinBalance?: number;
  createdAt?: Date;
  addresses?: unknown[];
}) => ({
  name: u.name,
  email: u.email,
  phone: u.phone ?? "",
  gender: u.gender ?? "",
  dateOfBirth: u.dateOfBirth ? new Date(u.dateOfBirth).toISOString().slice(0, 10) : "",
  image: u.image ?? "",
  provider: u.provider,
  hasPassword: !!u.password,
  coinBalance: u.coinBalance ?? 0,
  memberSince: u.createdAt ? new Date(u.createdAt).toISOString() : "",
  addresses: u.addresses ?? [],
});

/** The signed-in customer's profile. */
export async function GET() {
  const user = await getAccountUser();
  if (!user) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  return NextResponse.json({ account: toPublic(user) });
}

/** Update profile details, saved addresses and the profile photo. */
export async function PATCH(req: Request) {
  const user = await getAccountUser();
  if (!user) return NextResponse.json({ error: "Please sign in" }, { status: 401 });

  const body = await req.json().catch(() => ({}));

  if (body.profile !== undefined) {
    const parsed = sanitizeProfile(body.profile);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    user.name = parsed.data.name;
    user.phone = parsed.data.phone;
    user.gender = parsed.data.gender;
    user.dateOfBirth = parsed.data.dateOfBirth ?? undefined;
  }

  if (body.addresses !== undefined) {
    const parsed = sanitizeAddresses(body.addresses);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    user.addresses = parsed.data;
  }

  let previousImage = "";
  if (body.image !== undefined) {
    const next = String(body.image);
    if (next && !UPLOADED_IMAGE.test(next)) {
      return NextResponse.json({ error: "Please upload the photo again" }, { status: 400 });
    }
    previousImage = user.image ?? "";
    user.image = next;
  }

  await user.save();
  // The previous uploaded photo is no longer needed (checked after saving so it is no longer referenced)
  if (previousImage) await deleteUnusedUploads([previousImage], [user.image ?? ""]);
  return NextResponse.json({ account: toPublic(user) });
}
