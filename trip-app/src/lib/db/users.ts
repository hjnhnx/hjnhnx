import "server-only";
import { nanoid } from "nanoid";
import { appendRow, readTable, updateRow, type Stored } from "./sheets";
import type { Row } from "./schema";

export type UserRow = Stored<"Users">;
export type Role = "admin" | "member" | "guest";
export type UserStatus = "pending" | "active" | "rejected" | "deleted";

/** What is safe to send to the browser: never the password hash or token version. */
export type PublicUser = {
  id: string;
  phone: string;
  name: string;
  avatarUrl: string;
  avatarPublicId: string;
  birthday: string;
  tiktok: string;
  instagram: string;
  facebook: string;
  x: string;
  role: Role;
  status: UserStatus;
  isFirstLogin: boolean;
  joinedSince: string; // "YYYY-MM" or ""
  leader: boolean; // "Dẫn đoàn" badge (honour, no rights)
  createdAt: string;
};

export const isTrue = (v: string | undefined) => (v ?? "").toUpperCase() === "TRUE";

export function toPublicUser(u: UserRow): PublicUser {
  return {
    id: u.id,
    phone: u.phone,
    name: u.name,
    avatarUrl: u.avatarUrl,
    avatarPublicId: u.avatarPublicId,
    birthday: u.birthday,
    tiktok: u.tiktok,
    instagram: u.instagram,
    facebook: u.facebook,
    x: u.x,
    role: u.role as Role,
    status: u.status as UserStatus,
    isFirstLogin: isTrue(u.isFirstLogin),
    joinedSince: u.joinedSince,
    leader: isTrue(u.leader),
    createdAt: u.createdAt,
  };
}

export async function listUsers() {
  return readTable("Users");
}

export async function findUserById(id: string) {
  return (await readTable("Users")).find((u) => u.id === id) ?? null;
}

/** Phone lookup ignores guests, deleted and merged rows. */
export async function findUserByPhone(phone: string) {
  return (
    (await readTable("Users")).find(
      (u) => u.phone === phone && u.role !== "guest" && u.status !== "deleted" && !u.mergedInto,
    ) ?? null
  );
}

export async function createUser(data: Partial<Row<"Users">>) {
  const now = new Date().toISOString();
  const row: Partial<Row<"Users">> = {
    id: nanoid(10),
    tokenVersion: "0",
    isFirstLogin: "FALSE",
    createdAt: now,
    updatedAt: now,
    ...data,
  };
  await appendRow("Users", row);
  return row as Row<"Users">;
}

export async function updateUser(user: UserRow, patch: Partial<Row<"Users">>) {
  return updateRow("Users", user, { ...patch, updatedAt: new Date().toISOString() });
}

/** Members shown in the member list: real accounts that can log in. */
export async function listMembers() {
  return (await readTable("Users")).filter((u) => u.role !== "guest" && u.status === "active" && !u.mergedInto);
}
