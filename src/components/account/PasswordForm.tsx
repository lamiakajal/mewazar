"use client";

import React, { useState } from "react";
import { useToast } from "@/context/ToastContext";
import { accountInputClass } from "@/components/account/types";
import Tr from "@/components/ui/Tr";
import { useLocale } from "@/i18n/useLocale";

/** Change password (shown only for accounts created with an email and password). */
export default function PasswordForm() {
  const { tr } = useLocale();
  const toast = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next !== again) {
      toast.error("Passwords do not match", "Type the new password twice the same way.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not change the password");
      setCurrent("");
      setNext("");
      setAgain("");
      toast.success("Password changed", "Use the new password next time you sign in.");
    } catch (err) {
      toast.error("Password not changed", err instanceof Error ? err.message : "Please try again");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-stone-200 bg-surface p-5 shadow-soft">
      <h2 className="font-display text-lg font-bold text-stone-900"><Tr>Change password</Tr></h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <input type="password" required value={current} onChange={(e) => setCurrent(e.target.value)} className={accountInputClass} placeholder={tr("Current password")} autoComplete="current-password" />
        <input type="password" required minLength={6} value={next} onChange={(e) => setNext(e.target.value)} className={accountInputClass} placeholder={tr("New password")} autoComplete="new-password" />
        <input type="password" required minLength={6} value={again} onChange={(e) => setAgain(e.target.value)} className={accountInputClass} placeholder={tr("Repeat new password")} autoComplete="new-password" />
      </div>
      <button type="submit" disabled={busy} className="rounded-full bg-primary px-7 py-3 text-sm font-bold text-white transition hover:bg-primary-hover disabled:opacity-60 cursor-pointer">
        {busy ? "Changing..." : "Change password"}
      </button>
    </form>
  );
}
