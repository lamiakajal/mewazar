"use client";

import React, { useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { useToast } from "@/context/ToastContext";
import { markSignInPending } from "@/components/common/AuthToastWatcher";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Lock, Mail, User, ShieldCheck, FlaskConical } from "lucide-react";
import Tr from "@/components/ui/Tr";
import { useLocale } from "@/i18n/useLocale";

export default function LoginPage() {
  const { tr } = useLocale();
  const toast = useToast();
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [demo, setDemo] = useState<{ password: string; accounts: { key: string; label: string; email: string; role: string }[] } | null>(null);

  // The demo card only appears when the owner has switched demo accounts on (never on a normal live shop)
  useEffect(() => {
    fetch("/api/demo/status")
      .then((r) => r.json())
      .then((d) => d?.enabled && setDemo({ password: d.password, accounts: d.accounts }))
      .catch(() => undefined);
  }, []);

  const fillDemo = (acct: { email: string }) => {
    if (!demo) return;
    setIsRegister(false);
    setErrorMsg("");
    setEmail(acct.email);
    setPassword(demo.password);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setInfoMsg("");

    try {
      if (isRegister) {
        // Register API call
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Registration failed");
        }

        // With email confirmation on, the customer must click the link before signing in
        if (data.requiresVerification) {
          setInfoMsg("Account created! We sent a confirmation link to your email. Open it, then sign in.");
          setIsRegister(false);
          return;
        }

        // Auto sign-in after successful registration
        const signInRes = await signIn("credentials", {
          email,
          password,
          redirect: false,
        });

        if (signInRes?.error) {
          throw new Error(signInRes.error);
        }
        toast.success("Account created", "Welcome! You are signed in.");
        router.push("/");
        router.refresh();
      } else {
        // Credentials Login
        const res = await signIn("credentials", {
          email,
          password,
          redirect: false,
        });

        if (res?.error) {
          throw new Error(res.error);
        }
        toast.success("Welcome back!", "You are signed in.");
        router.push("/");
        router.refresh();
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-canvas min-h-[85vh] py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-md w-full bg-surface rounded-3xl border border-stone-200/80 p-8 sm:p-10 shadow-sm space-y-6">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-gold-700 transition mb-4"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span><Tr>Back to Store</Tr></span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-heading">
            {isRegister ? tr("Create Account") : tr("Welcome Back")}
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            {isRegister
              ? tr("Join Mewazar to track your harvests & save favorite picks.")
              : tr("Sign in to access your saved wishlist and past orders.")}
          </p>
        </div>

        {infoMsg && (
            <p role="status" className="rounded-xl bg-leaf-50 px-4 py-3 text-xs font-semibold text-leaf-700">
              {infoMsg}
            </p>
          )}
          {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-semibold">
            <Tr>{errorMsg}</Tr>
          </div>
        )}

        {/* Social Logins: Google first, Facebook only when it is switched on */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => {
              markSignInPending();
              signIn("google", { callbackUrl: "/" });
            }}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm font-bold text-stone-700 transition hover:bg-stone-100 cursor-pointer"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            <span><Tr>Continue with Google</Tr></span>
          </button>

          {process.env.NEXT_PUBLIC_FACEBOOK_LOGIN === "true" && (
            <button
              type="button"
              onClick={() => {
                markSignInPending();
                signIn("facebook", { callbackUrl: "/" });
              }}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#1877F2] px-4 py-3 text-sm font-bold text-white transition hover:brightness-110 cursor-pointer"
            >
              <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.413c0-3.026 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.265h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
              </svg>
              <span><Tr>Continue with Facebook</Tr></span>
            </button>
          )}
        </div>

        <div className="relative flex items-center justify-center">
          <div className="border-t border-stone-200 w-full" />
          <span className="bg-surface px-3 text-xs font-bold uppercase tracking-wider text-stone-500 absolute">
            <Tr>Or with email</Tr>
          </span>
        </div>

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-stone-600">
                <Tr>Full Name</Tr>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="e.g. Tariq Mehmood"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2.5 text-xs ps-10 focus:outline-none focus:ring-2 focus:ring-gold-500 text-stone-800"
                />
                <User className="w-4 h-4 text-stone-500 absolute start-3 top-3" />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-wider text-stone-600">
              <Tr>Email Address</Tr>
            </label>
            <div className="relative">
              <input
                type="email"
                required
                placeholder="you@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2.5 text-xs ps-10 focus:outline-none focus:ring-2 focus:ring-gold-500 text-stone-800"
              />
              <Mail className="w-4 h-4 text-stone-500 absolute start-3 top-3" />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-wider text-stone-600">
              <Tr>Password</Tr>
            </label>
            <div className="relative">
              <input
                type="password"
                required
                placeholder={tr("At least 6 characters")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2.5 text-xs ps-10 focus:outline-none focus:ring-2 focus:ring-gold-500 text-stone-800"
              />
              <Lock className="w-4 h-4 text-stone-500 absolute start-3 top-3" />
            </div>
          </div>
          {errorMsg.toLowerCase().includes("confirm your email") && (
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/resend-verification", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ email }),
                });
                setInfoMsg("If your account is waiting for confirmation, we sent a new link.");
              }}
              className="text-xs font-bold text-heading underline underline-offset-2 cursor-pointer"
            >
              <Tr>Send the confirmation link again</Tr>
            </button>
          )}
          {!isRegister && (
            <p className="text-end text-xs">
              <Link href="/forgot-password" className="font-bold text-heading underline underline-offset-2">
                <Tr>Forgot password?</Tr>
              </Link>
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-bold uppercase tracking-wider transition shadow-sm cursor-pointer disabled:opacity-50"
          >
            {loading
              ? tr("Processing...")
              : isRegister
                ? tr("Create Account")
                : tr("Sign In")}
          </button>
        </form>

        {demo && (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50 p-4" aria-labelledby="demo-heading">
            <h2 id="demo-heading" className="flex items-center gap-2 text-sm font-bold text-stone-900">
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              <Tr>Demo credentials</Tr>
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              <Tr>Try the shop with a sample account. Demo accounts are read-only: changes are disabled to protect store data.</Tr>
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {demo.accounts.map((a) => (
                <button
                  key={a.key}
                  type="button"
                  onClick={() => fillDemo(a)}
                  className="min-h-11 cursor-pointer rounded-xl border border-stone-300 bg-surface px-3 py-2 text-sm font-bold text-stone-800 transition hover:border-primary hover:bg-primary hover:text-white"
                >
                  {a.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm text-stone-600">
              <Tr>Then press Sign In.</Tr>
            </p>
          </div>
        )}

        <div className="text-center pt-2">
          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setErrorMsg("");
            }}
            className="text-xs font-semibold text-gold-700 hover:text-gold-800 transition cursor-pointer"
          >
            {isRegister
              ? tr("Already have an account? Sign In")
              : tr("Don't have an account? Sign Up")}
          </button>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-xs text-stone-500 pt-2 border-t border-stone-100">
          <ShieldCheck className="w-3.5 h-3.5 text-leaf-600" />
          <span>Secure Hybrid Checkout & Saved Profile</span>
        </div>
      </div>
    </div>
  );
}
