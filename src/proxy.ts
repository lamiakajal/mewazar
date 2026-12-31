import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

/**
 * Read-only guard for demo accounts. Every request that could change data (anything except GET/HEAD/OPTIONS)
 * is refused for a signed-in demo user, in one place, before it reaches any API route. Hiding buttons in the page
 * is not relied on. Only sign-out and the shopping assistant (which stores nothing) are allowed.
 */
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const ALLOWED_WRITES = [/^\/api\/auth\//, /^\/api\/v1\/assistant\/chat$/];

export async function proxy(req: NextRequest) {
  if (SAFE_METHODS.has(req.method)) return NextResponse.next();
  const path = req.nextUrl.pathname;
  if (ALLOWED_WRITES.some((r) => r.test(path))) return NextResponse.next();

  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (token?.isDemo) {
    return NextResponse.json(
      { error: "Demo mode: this action is disabled to protect store data.", demo: true },
      { status: 403, headers: { "x-demo-blocked": "1" } },
    );
  }
  return NextResponse.next();
}

export const config = { matcher: ["/api/:path*"] };
