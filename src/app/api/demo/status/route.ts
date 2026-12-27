import { NextResponse } from "next/server";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, demoAccountsEnabled } from "@/lib/demo";

// Tells the login page whether to show the demo card. Nothing is revealed when demo accounts are off.
export async function GET() {
  if (!demoAccountsEnabled()) return NextResponse.json({ enabled: false });
  return NextResponse.json({
    enabled: true,
    password: DEMO_PASSWORD,
    accounts: DEMO_ACCOUNTS.map(({ key, label, email, role }) => ({ key, label, email, role })),
  });
}
