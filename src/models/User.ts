import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  password?: string;
  image?: string;
  role: "customer" | "moderator" | "admin";
  /** What a moderator may do (see lib/permissions.ts). Admins can do everything. */
  permissions?: string[];
  /** Public sample account (see lib/demo.ts). */
  isDemo?: boolean;
  provider: "credentials" | "google" | "github" | "facebook";
  phone?: string;
  gender?: "male" | "female" | "other" | "";
  dateOfBirth?: Date;
  /** Saved delivery addresses (up to 5); one can be the default. */
  addresses?: {
    label: string;
    fullName: string;
    phone: string;
    address: string;
    city: string;
    postalCode?: string;
    isDefault: boolean;
  }[];
  resetTokenHash?: string;
  resetTokenExpires?: Date;
  coinBalance: number;
  /** null = waiting for email verification; undefined = existing account (treated as verified). */
  emailVerified?: Date | null;
  verifyTokenHash?: string;
  verifyTokenExpires?: Date;
  address?: {
    street?: string;
    city?: string;
    postalCode?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      select: false, // Don't return password in queries by default
    },
    image: {
      type: String,
      default: "",
    },
    // Password reset: only a hash of the emailed token is stored
    coinBalance: { type: Number, default: 0, min: 0 },
    emailVerified: { type: Date, default: undefined },
    verifyTokenHash: { type: String, select: false },
    verifyTokenExpires: { type: Date, select: false },
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
    permissions: { type: [String], default: [] },
    /** Public sample account (see lib/demo.ts). Read-only, and only usable when ENABLE_DEMO_ACCOUNTS=true. */
    isDemo: { type: Boolean, default: false },
    role: {
      type: String,
      enum: ["customer", "moderator", "admin"],
      default: "customer",
    },
    provider: {
      type: String,
      enum: ["credentials", "google", "github", "facebook"],
      default: "credentials",
    },
    gender: { type: String, enum: ["male", "female", "other", ""], default: "" },
    dateOfBirth: { type: Date },
    addresses: {
      type: [
        {
          label: { type: String, default: "Home", maxlength: 30 },
          fullName: { type: String, required: true, maxlength: 100 },
          phone: { type: String, required: true, maxlength: 20 },
          address: { type: String, required: true, maxlength: 300 },
          city: { type: String, required: true, maxlength: 60 },
          postalCode: { type: String, default: "", maxlength: 12 },
          isDefault: { type: Boolean, default: false },
        },
      ],
      default: [],
    },
    phone: {
      type: String,
      default: "",
    },
    address: {
      street: { type: String, default: "" },
      city: { type: String, default: "" },
      postalCode: { type: String, default: "" },
    },
  },
  {
    timestamps: true,
  },
);

const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);

export default User;
