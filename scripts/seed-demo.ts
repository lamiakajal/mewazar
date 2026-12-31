/**
 * Creates (or refreshes) the three public demo accounts: Demo Buyer, Demo Seller (moderator) and Demo Admin.
 *
 *   npx tsx scripts/seed-demo.ts --dry-run     show what would happen, touch nothing
 *   npx tsx scripts/seed-demo.ts               create/refresh the demo accounts
 *
 * Safety rules:
 *  - only emails ending in @demo.mewazar.test are ever written; real accounts are never modified
 *  - it refuses to run against a database whose name does not look like a demo/staging/test/dev database,
 *    unless you add --force (do not force it on your real shop database)
 *  - the demo accounts only work when ENABLE_DEMO_ACCOUNTS=true on the server
 */
import bcrypt from "bcryptjs";

const args = new Set(process.argv.slice(2));
const dryRun = args.has("--dry-run");
const force = args.has("--force");

async function main() {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // no .env.local: rely on the shell environment
  }
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set (put it in .env.local or the environment).");

  let dbName = "";
  try {
    dbName = new URL(uri).pathname.replace(/^\//, "").split("?")[0];
  } catch {
    // unusual connection string: treat as unknown name
  }
  const looksSafe = /demo|staging|test|dev/i.test(dbName);
  console.log(`Database: ${dbName || "(default)"}${looksSafe ? "" : "  <- does not look like a demo/staging database"}`);
  if (!looksSafe && !force && !dryRun) {
    throw new Error(
      "Refusing to seed: the database name does not contain demo, staging, test or dev. " +
        "Use a separate demo database for demo accounts. (--force overrides this; do not use it on your real shop.)",
    );
  }

  const { DEMO_ACCOUNTS, DEMO_PASSWORD } = await import("@/lib/demo");
  const { PERMISSION_KEYS } = await import("@/lib/permissions");

  if (dryRun) {
    for (const a of DEMO_ACCOUNTS) console.log(`[dry run] would upsert ${a.email} (${a.role})`);
    console.log("[dry run] nothing was written.");
    return;
  }

  const { connectToDatabase } = await import("@/lib/mongodb");
  const { default: User } = await import("@/models/User");
  await connectToDatabase();

  const password = await bcrypt.hash(DEMO_PASSWORD, 12);
  for (const a of DEMO_ACCOUNTS) {
    const existing = await User.findOne({ email: a.email }).select("isDemo").lean<{ isDemo?: boolean }>();
    if (existing && !existing.isDemo) {
      console.log(`SKIPPED ${a.email}: an account with this email already exists and is not a demo account.`);
      continue;
    }
    await User.updateOne(
      { email: a.email },
      {
        $set: {
          name: a.name,
          password,
          role: a.role,
          permissions: a.role === "moderator" ? PERMISSION_KEYS : [],
          isDemo: true,
          provider: "credentials",
          emailVerified: new Date(),
        },
        $setOnInsert: { coinBalance: 0 },
      },
      { upsert: true },
    );
    console.log(`${existing ? "Refreshed" : "Created"} ${a.email} (${a.role})`);
  }
  console.log("Done. Set ENABLE_DEMO_ACCOUNTS=true on the demo site to let people sign in with them.");
  process.exit(0);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
