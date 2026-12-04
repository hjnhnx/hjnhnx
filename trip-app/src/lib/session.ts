import { SignJWT, jwtVerify } from "jose";

/**
 * Session = signed JWT in an httpOnly cookie. Edge-safe (no node imports) so the
 * proxy can read it for optimistic redirects. The proxy trusts it only for routing;
 * every server read re-checks the user row (status + tokenVersion) via lib/auth.
 */
export const SESSION_COOKIE = "trip_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export type SessionPayload = {
  uid: string;
  role: string;
  tv: number; // token version: bumped on password change/reset → old sessions die
  fl: boolean; // first login pending → force /onboarding
};

function key() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("Missing AUTH_SECRET");
  return new TextEncoder().encode(secret);
}

export async function signSession(p: SessionPayload) {
  return new SignJWT(p)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(key());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: MAX_AGE,
};
