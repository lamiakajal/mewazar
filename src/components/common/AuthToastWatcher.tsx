"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useToast } from "@/context/ToastContext";

const PENDING_KEY = "mewazar-signin-pending";

/** Call right before redirecting to Google/Facebook, so the welcome toast shows after the visitor returns. */
export function markSignInPending(): void {
  try {
    sessionStorage.setItem(PENDING_KEY, "1");
  } catch {
    // Storage can be unavailable; the toast is simply skipped.
  }
}

/** Shows a "Welcome" toast once, after a sign in that needed a redirect (Google, Facebook). */
export default function AuthToastWatcher() {
  const { status, data } = useSession();
  const toast = useToast();

  useEffect(() => {
    if (status !== "authenticated") return;
    let pending = false;
    try {
      pending = sessionStorage.getItem(PENDING_KEY) === "1";
      if (pending) sessionStorage.removeItem(PENDING_KEY);
    } catch {
      return;
    }
    if (!pending) return;
    const first = data?.user?.name?.split(" ")[0];
    const timer = setTimeout(() => toast.success(first ? `Welcome, ${first}!` : "Signed in", "You are now signed in."), 300);
    return () => clearTimeout(timer);
  }, [status, data, toast]);

  return null;
}
