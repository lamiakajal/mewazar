"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { Coins, LogOut, Package, Search } from "lucide-react";
import { queueToast } from "@/context/ToastContext";
import { useSettings } from "@/context/SettingsContext";
import AddressBook from "@/components/account/AddressBook";
import PasswordForm from "@/components/account/PasswordForm";
import ProfileForm from "@/components/account/ProfileForm";
import type { AccountData } from "@/components/account/types";
import Tr from "@/components/ui/Tr";
import { useLocale } from "@/i18n/useLocale";

/** "My account": profile, saved addresses, password and shortcuts. Customers edit everything themselves. */
export default function AccountView() {
  const { tr } = useLocale();
  const router = useRouter();
  const { status } = useSession();
  const { rewards } = useSettings();
  const [account, setAccount] = useState<AccountData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
    if (status !== "authenticated") return;
    fetch("/api/account")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("failed"))))
      .then((d) => setAccount(d.account))
      .catch(() => setFailed(true));
  }, [status, router]);

  if (failed) {
    return <p className="mx-auto max-w-md px-4 py-24 text-center text-stone-600"><Tr>We could not load your account. Please refresh the page.</Tr></p>;
  }

  if (!account) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-12" aria-busy="true">
        <div className="skeleton h-12 w-64 rounded-xl" />
        <div className="skeleton h-80 rounded-2xl" />
      </div>
    );
  }

  const since = account.memberSince ? new Date(account.memberSince).toLocaleDateString("en-PK", { year: "numeric", month: "long" }) : "";

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:py-16">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-heading"><Tr>My account</Tr></h1>
          <p className="mt-1 text-sm text-stone-600">
            {account.name}
            {since ? ` · member since ${since}` : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            queueToast({ type: "info", title: "Signed out", message: "See you again soon." });
            signOut({ callbackUrl: "/" });
          }}
          className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-5 py-2.5 text-sm font-bold text-stone-700 transition hover:border-rose-400 hover:text-rose-600 cursor-pointer"
        >
          <LogOut className="h-4 w-4" /> <Tr>Sign out</Tr>
        </button>
      </header>

      <nav aria-label={tr("Shortcuts")} className="grid gap-3 sm:grid-cols-3">
        <Link href="/orders" className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-surface p-4 text-sm font-bold text-stone-800 transition hover:border-gold-400">
          <Package className="h-5 w-5 text-gold-600" /> <Tr>My orders</Tr>
        </Link>
        <Link href="/track" className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-surface p-4 text-sm font-bold text-stone-800 transition hover:border-gold-400">
          <Search className="h-5 w-5 text-gold-600" /> <Tr>Track an order</Tr>
        </Link>
        {rewards.enabled && (
          <Link href="/rewards" className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-surface p-4 text-sm font-bold text-stone-800 transition hover:border-gold-400">
            <Coins className="h-5 w-5 text-gold-600" /> {account.coinBalance} reward coins
          </Link>
        )}
      </nav>

      <ProfileForm account={account} onSaved={setAccount} />
      <AddressBook account={account} onSaved={setAccount} />
      {account.hasPassword ? (
        <PasswordForm />
      ) : (
        <p className="rounded-2xl border border-stone-200 bg-surface p-5 text-sm text-stone-600">
          You sign in with {account.provider}, so there is no password to manage here.
        </p>
      )}
    </div>
  );
}
