"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { getCurrentUserRow, requireAdmin } from "@/lib/auth";
import { findMerge, mergeGuestInto, mergePreview, undoMerge, undoPreview, type UndoPreview } from "@/lib/db/merge";
import { findUserById, updateUser } from "@/lib/db/users";

export type MergePreview = Awaited<ReturnType<typeof mergePreview>>;

function isGuest(u: Awaited<ReturnType<typeof findUserById>>) {
  return !!u && u.role === "guest" && u.status === "active" && !u.mergedInto;
}

export async function previewMerge(guestId: string, userId: string): Promise<{ error: string } | { ok: true; preview: MergePreview }> {
  await requireAdmin();
  const [guest, user] = await Promise.all([findUserById(guestId), findUserById(userId)]);
  if (!isGuest(guest)) return { error: "Không tìm thấy khách này" };
  if (!user || user.role === "guest" || user.mergedInto) return { error: "Không tìm thấy tài khoản" };
  return { ok: true, preview: await mergePreview(guestId, userId) };
}

/**
 * Merge a guest into a real account (needs the admin's password; undo with unmergeGuest).
 * `approve`: the account is a pending sign-up; approve it in the same step.
 */
export async function mergeGuest(
  guestId: string,
  userId: string,
  password: string,
  approve = false,
): Promise<{ error: string } | { ok: true }> {
  await requireAdmin();
  const admin = await getCurrentUserRow();
  if (!admin) return { error: "Phiên đăng nhập đã hết hạn" };
  if (!password || !(await bcrypt.compare(password, admin.passwordHash))) return { error: "Mật khẩu không đúng" };

  const [guest, user] = await Promise.all([findUserById(guestId), findUserById(userId)]);
  if (!guest || !isGuest(guest)) return { error: "Không tìm thấy khách này (có thể đã được ghép)" };
  if (!user || user.role === "guest" || user.mergedInto) return { error: "Không tìm thấy tài khoản" };
  const ok = user.status === "active" || (approve && user.status === "pending");
  if (!ok) return { error: "Tài khoản này chưa hoạt động" };

  const target =
    user.status === "pending"
      ? await updateUser(user, { status: "active", approvedBy: admin.id, approvedAt: new Date().toISOString(), rejectReason: "" })
      : user;
  await mergeGuestInto(guest, target, admin.id);
  revalidatePath("/", "layout");
  return { ok: true };
}

async function loadMerge(
  mergeId: string,
): Promise<
  | { error: string }
  | { m: NonNullable<Awaited<ReturnType<typeof findMerge>>>; guest: NonNullable<Awaited<ReturnType<typeof findUserById>>> }
> {
  const m = await findMerge(mergeId);
  if (!m || m.undoneAt) return { error: "Lần ghép này không còn (có thể đã được tách)" };
  const guest = await findUserById(m.guestId);
  if (!guest || guest.role !== "guest" || guest.mergedInto !== m.userId) return { error: "Không tìm thấy khách đã ghép" };
  return { m, guest };
}

export async function previewUnmerge(mergeId: string): Promise<{ error: string } | { ok: true; preview: UndoPreview }> {
  await requireAdmin();
  const r = await loadMerge(mergeId);
  if ("error" in r) return { error: r.error };
  return { ok: true, preview: await undoPreview(r.m) };
}

/** Undo a guest merge (admin, password required): the guest gets their tours and expenses back. */
export async function unmergeGuest(mergeId: string, password: string): Promise<{ error: string } | { ok: true }> {
  await requireAdmin();
  const admin = await getCurrentUserRow();
  if (!admin) return { error: "Phiên đăng nhập đã hết hạn" };
  if (!password || !(await bcrypt.compare(password, admin.passwordHash))) return { error: "Mật khẩu không đúng" };
  const r = await loadMerge(mergeId);
  if ("error" in r) return { error: r.error };
  await undoMerge(r.m, r.guest, admin.id);
  revalidatePath("/", "layout");
  return { ok: true };
}
