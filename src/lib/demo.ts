/**
 * Demo accounts: public sample logins so people can look around the shop, the staff area and the buyer
 * account without being able to change anything.
 *
 * Switched OFF by default. They only work when ENABLE_DEMO_ACCOUNTS=true, and they are meant for a
 * separate demo/staging site with its own demo database. The password below is public on purpose.
 * Never enable this on a site whose database holds real customers or orders: the demo admin can read them.
 */
export const DEMO_DOMAIN = "demo.mewazar.test";
export const DEMO_PASSWORD = "DemoMewazar#2026";

export const DEMO_ACCOUNTS = [
  { key: "buyer", label: "Demo Buyer", email: `buyer@${DEMO_DOMAIN}`, name: "Demo Buyer", role: "customer" },
  { key: "seller", label: "Demo Seller", email: `seller@${DEMO_DOMAIN}`, name: "Demo Seller", role: "moderator" },
  { key: "admin", label: "Demo Admin", email: `admin@${DEMO_DOMAIN}`, name: "Demo Admin", role: "admin" },
] as const;

export const demoAccountsEnabled = () => process.env.ENABLE_DEMO_ACCOUNTS === "true";
export const isDemoEmail = (email: string) => email.toLowerCase().endsWith(`@${DEMO_DOMAIN}`);

export const DEMO_BLOCKED_MESSAGE = "Demo mode: this action is disabled to protect store data.";
