import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getAccountUser } from "@/lib/account";
import { connectToDatabase } from "@/lib/mongodb";
import { rateLimit, tooManyRequests } from "@/lib/rate-limit";
import User from "@/models/User";

/** Change the password. Only accounts that have a password (email sign up) can use this. */
export async function POST(req: Request) {
  const account = await getAccountUser();
  if (!account) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  if (!(await rateLimit(`password:${account.email}`, 8, 60 * 60 * 1000))) return tooManyRequests();

  const body = await req.json().catch(() => ({}));
  const current = String(body.currentPassword ?? "");
  const next = String(body.newPassword ?? "");

  if (next.length < 6) {
    return NextResponse.json({ error: "The new password must be at least 6 characters" }, { status: 400 });
  }

  // The password field is not selected by default
  await connectToDatabase();
  const user = await User.findById(account._id).select("+password");
  if (!user?.password) {
    return NextResponse.json({ error: "This account signs in with Google or Facebook, so it has no password to change." }, { status: 400 });
  }
  if (!(await bcrypt.compare(current, user.password))) {
    return NextResponse.json({ error: "Your current password is not correct" }, { status: 400 });
  }

  user.password = await bcrypt.hash(next, 12);
  await user.save();
  return NextResponse.json({ ok: true });
}
