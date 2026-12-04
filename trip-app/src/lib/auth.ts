import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, sessionCookieOptions, signSession, verifySession } from "./session";
import { findUserById, isTrue, toPublicUser, type PublicUser, type UserRow } from "./db/users";

/**
 * Data Access Layer: the only place that turns a cookie into a user.
 * Returns null when there is no valid session, the account is not active,
 * or the password changed since the cookie was issued.
 */
export const getCurrentUser = cache(async (): Promise<PublicUser | null> => {
  const row = await getCurrentUserRow();
  return row ? toPublicUser(row) : null;
});

export const getCurrentUserRow = cache(async (): Promise<UserRow | null> => {
  const session = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const user = await findUserById(session.uid);
  if (!user || user.status !== "active" || user.mergedInto) return null;
  if (Number(user.tokenVersion || 0) !== session.tv) return null;
  return user;
});

/** For pages/actions that need a logged-in user who has finished onboarding. */
export async function requireUser(): Promise<PublicUser> {
  const user = await getCurrentUser();
  if (!user) {
    const hasCookie = (await cookies()).has(SESSION_COOKIE);
    redirect(hasCookie ? "/api/auth/reset" : "/login");
  }
  if (user.isFirstLogin) redirect("/onboarding");
  return user;
}

export async function requireAdmin(): Promise<PublicUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/");
  return user;
}

/** Issue (or refresh) the session cookie from the current user row. */
export async function startSession(user: UserRow) {
  const token = await signSession({
    uid: user.id,
    role: user.role,
    tv: Number(user.tokenVersion || 0),
    fl: isTrue(user.isFirstLogin),
  });
  (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions);
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
