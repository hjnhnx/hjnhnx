"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { destroyAsset } from "@/lib/cloudinary";
import { invalidateSheets } from "@/lib/db/sheets";
import { findUserById, updateUser } from "@/lib/db/users";

export async function approveUser(userId: string) {
  const admin = await requireAdmin();
  const user = await findUserById(userId);
  if (!user || user.status !== "pending") return { error: "Không tìm thấy đăng ký đang chờ" };
  const now = new Date().toISOString();
  await updateUser(user, { status: "active", approvedBy: admin.id, approvedAt: now, rejectReason: "" });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function rejectUser(userId: string, reason: string) {
  const admin = await requireAdmin();
  const user = await findUserById(userId);
  if (!user || user.status !== "pending") return { error: "Không tìm thấy đăng ký đang chờ" };
  await updateUser(user, {
    status: "rejected",
    rejectReason: reason.trim().slice(0, 200),
    approvedBy: admin.id,
    approvedAt: new Date().toISOString(),
    avatarUrl: "",
    avatarPublicId: "",
  });
  // A rejected sign-up never becomes a member, so its photo is not kept.
  if (user.avatarPublicId) await destroyAsset(user.avatarPublicId).catch(() => false);
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Admin: drop the cached Sheet data, e.g. after editing the Google Sheet by hand. */
export async function refreshSheetData() {
  await requireAdmin();
  invalidateSheets();
  revalidatePath("/", "layout");
  return { ok: true };
}
