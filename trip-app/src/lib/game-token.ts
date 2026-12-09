import "server-only";
import { SignJWT } from "jose";
import type { PublicUser } from "./db/users";

/** The game server (game-server/) is configured: its address and the shared secret. */
export const gameConfigured = () => !!process.env.GAME_SECRET && !!process.env.NEXT_PUBLIC_GAME_URL;

/** A short-lived pass for the game server, saying who the player is. */
export async function signGameToken(user: PublicUser) {
  return new SignJWT({ name: user.name, avatar: user.avatarUrl }) // raw URL: the page sizes it with <Avatar>
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setAudience("game")
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(new TextEncoder().encode(process.env.GAME_SECRET!));
}
