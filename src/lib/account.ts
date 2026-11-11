import mongoose from "mongoose";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";

/** The signed-in customer's account document (full, so callers can update and save), or null. */
export async function getAccountUser() {
  const session = await getServerSession(authOptions);
  const id = (session?.user as { id?: string } | undefined)?.id;
  const email = session?.user?.email?.toLowerCase();
  if (!id && !email) return null;

  await connectToDatabase();
  if (id && mongoose.isValidObjectId(id)) {
    const byId = await User.findById(id);
    if (byId) return byId;
  }
  return email ? User.findOne({ email }) : null;
}
