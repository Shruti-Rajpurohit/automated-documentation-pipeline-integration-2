import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { isSsoMode, sessionCookieHeader, verifyPassword } from "@/lib/identity";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (isSsoMode()) {
    return NextResponse.json({ error: "Password login is disabled while SSO is enabled." }, { status: 403 });
  }
  let body: Record<string, unknown>;
  try {
    body = await req.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password || email.length > 320 || password.length > 256) {
    return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  }
  const [user] = await db.select({
    id: users.id,
    organizationId: users.organizationId,
    name: users.name,
    role: users.role,
    email: users.email,
    passwordHash: users.passwordHash,
  }).from(users).where(eq(users.email, email));
  if (!user?.passwordHash || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
  }
  return NextResponse.json(
    {
      actor: {
        id: user.id,
        organizationId: user.organizationId,
        name: user.name,
        role: user.role,
        email: user.email,
      },
    },
    { headers: { "set-cookie": sessionCookieHeader(user.id) } }
  );
}
