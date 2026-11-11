import React from "react";
import type { Metadata } from "next";
import AccountView from "@/components/account/AccountView";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

export default function AccountPage() {
  return <AccountView />;
}
