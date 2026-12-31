import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { demoAccountsEnabled } from "@/lib/demo";
import GoogleProvider from "next-auth/providers/google";
import GitHubProvider from "next-auth/providers/github";
import FacebookProvider from "next-auth/providers/facebook";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import { isAdminEmail } from "@/lib/admin-emails";
import { rateLimit } from "@/lib/rate-limit";

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
  },
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
    // GitHub and Facebook are optional: they only appear when their keys are set
    ...(process.env.GITHUB_CLIENT_ID
      ? [
          GitHubProvider({
            clientId: process.env.GITHUB_CLIENT_ID,
            clientSecret: process.env.GITHUB_CLIENT_SECRET || "",
          }),
        ]
      : []),
    ...(process.env.FACEBOOK_CLIENT_ID
      ? [
          FacebookProvider({
            clientId: process.env.FACEBOOK_CLIENT_ID,
            clientSecret: process.env.FACEBOOK_CLIENT_SECRET || "",
          }),
        ]
      : []),
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email and password are required");
        }

        // Slow down password guessing: 8 tries per 15 minutes per address and IP
        const forwarded = (
          req?.headers as
            | Record<string, string | string[] | undefined>
            | undefined
        )?.["x-forwarded-for"];
        const ip = String(
          Array.isArray(forwarded) ? forwarded[0] : (forwarded ?? "unknown"),
        )
          .split(",")[0]
          .trim();
        if (
          !(await rateLimit(
            `login:${ip}:${credentials.email.toLowerCase()}`,
            8,
            15 * 60 * 1000,
          ))
        ) {
          throw new Error(
            "Too many attempts. Please wait a few minutes and try again.",
          );
        }

        await connectToDatabase();

        const user = await User.findOne({
          email: credentials.email.toLowerCase(),
        }).select("+password");

        // Demo accounts exist only while the owner has switched demo mode on
        if (user?.isDemo && !demoAccountsEnabled()) {
          throw new Error("Invalid email or password");
        }

        // One generic message so nobody can find out which emails have accounts
        if (!user || !user.password) {
          throw new Error("Invalid email or password");
        }

        const isMatch = await bcrypt.compare(
          credentials.password,
          user.password,
        );

        if (!isMatch) {
          throw new Error("Invalid email or password");
        }

        // New email/password accounts must confirm their address first (older accounts are unaffected)
        if (user.emailVerified === null) {
          throw new Error(
            "Please confirm your email first. We sent you a link. Check your spam folder too.",
          );
        }

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          image: user.image || "",
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (!user.email) return false;

      if (
        account &&
        ["google", "github", "facebook"].includes(account.provider)
      ) {
        // Google and GitHub confirm the email address; Facebook may not, so it never grants admin
        const emailIsVerified =
          account.provider === "google" || account.provider === "github";
        await connectToDatabase();

        const userEmail = user.email.toLowerCase();
        const existingUser = await User.findOne({ email: userEmail });

        if (!existingUser) {
          await User.create({
            name: user.name || "Customer",
            email: userEmail,
            image: user.image || "",
            provider: account.provider as "google" | "github" | "facebook",
            role: emailIsVerified && isAdminEmail(userEmail) ? "admin" : "customer",
          });
        } else if (
          emailIsVerified &&
          isAdminEmail(userEmail) &&
          existingUser.role !== "admin"
        ) {
          // Google and GitHub verify the email address, so promotion is safe here.
          existingUser.role = "admin";
          await existingUser.save();
        }
      }
      return true;
    },
    async jwt({ token, user, account, trigger }) {
      if (account) token.provider = account.provider;

      // Role, name and photo can change while someone is signed in: re-read them every 5 minutes,
      // and right away after the customer saves their profile (the page calls session update).
      const refreshDue =
        !token.roleCheckedAt ||
        Date.now() - Number(token.roleCheckedAt) > 5 * 60 * 1000;
      if (!user && token.email && (trigger === "update" || refreshDue)) {
        try {
          await connectToDatabase();
          const fresh = await User.findOne({ email: String(token.email).toLowerCase() })
            .select("role name image isDemo")
            .lean<{ role?: string; name?: string; image?: string; isDemo?: boolean }>();
          token.role = fresh?.role || "customer";
          token.isDemo = !!fresh?.isDemo;
          if (fresh?.name) token.name = fresh.name;
          if (fresh?.image) token.picture = fresh.image;
          token.roleCheckedAt = Date.now();
        } catch {
          // keep the previous role if the database is unreachable
        }
      }

      if (user) {
        // Always use our own database id and role (OAuth ids belong to the provider)
        await connectToDatabase();
        const dbUser = await User.findOne({ email: user.email?.toLowerCase() })
          .select("_id role name image isDemo")
          .lean<{ _id: { toString(): string }; role?: string; name?: string; image?: string; isDemo?: boolean }>();
        token.id = dbUser ? dbUser._id.toString() : user.id;
        token.role = dbUser?.role || "customer";
        token.isDemo = !!dbUser?.isDemo;
        // A photo or name saved in "My account" wins over the one from Google or Facebook
        if (dbUser?.name) token.name = dbUser.name;
        if (dbUser?.image) token.picture = dbUser.image;
        token.roleCheckedAt = Date.now();
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string }).id = token.id as string;
        (session.user as { role?: string }).role = token.role as string;
        (session.user as { provider?: string }).provider = token.provider as
          | string
          | undefined;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  secret: process.env.NEXTAUTH_SECRET,
};
