"use server";
import { notify } from "@/lib/push";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { endSession, getCurrentUserRow, startSession } from "@/lib/auth";
import { createUser, findUserByPhone, isTrue, listUsers, updateUser } from "@/lib/db/users";
import { destroyAsset } from "@/lib/cloudinary";
import { normalizePhone } from "@/lib/phone";
import { parseNewPassword, parseProfile, type FormState } from "@/lib/profile-input";
import { isFounder } from "@/lib/roles";

function safeNext(next: FormDataEntryValue | null) {
  const n = String(next ?? "");
  return n.startsWith("/") && !n.startsWith("//") ? n : "/";
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const phone = normalizePhone(String(form.get("phone") ?? ""));
  const password = String(form.get("password") ?? "");
  if (!phone || !password) return { error: "Nhập số điện thoại và mật khẩu" };

  // Prefer an active/pending account when the same phone was rejected before.
  const candidates = (await listUsers()).filter(
    (u) => u.phone === phone && u.role !== "guest" && u.status !== "deleted" && !u.mergedInto,
  );
  const user =
    candidates.find((u) => u.status === "active") ??
    candidates.find((u) => u.status === "pending") ??
    candidates[0];

  if (!user || !user.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
    return { error: "Sai số điện thoại hoặc mật khẩu" };
  }
  if (user.status === "pending") return { error: "Tài khoản đang chờ admin duyệt" };
  if (user.status === "rejected") {
    return { error: `Đăng ký đã bị từ chối${user.rejectReason ? `: ${user.rejectReason}` : ""}` };
  }

  await startSession(user);
  redirect(isTrue(user.isFirstLogin) ? "/onboarding" : safeNext(form.get("next")));
}

export async function logout() {
  await endSession();
  redirect("/login");
}

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const profile = parseProfile(form);
  if ("error" in profile) return { error: profile.error };
  const pw = parseNewPassword(form);
  if ("error" in pw) return { error: pw.error };

  const existing = await findUserByPhone(profile.values.phone);
  if (existing && existing.status !== "rejected") {
    return {
      error:
        existing.status === "pending"
          ? "Số điện thoại này đã đăng ký và đang chờ duyệt"
          : "Số điện thoại này đã có tài khoản",
    };
  }

  await createUser({
    ...profile.values,
    passwordHash: await bcrypt.hash(pw.password, 10),
    role: "member",
    status: "pending",
    isFirstLogin: "FALSE",
    createdBy: "self",
  });
  notify("admins", {
    title: "📋 Đăng ký thành viên mới",
    body: `${profile.values.name} vừa đăng ký, đang chờ duyệt.`,
    url: "/admin?tab=users",
    tag: "pending-users",
  });
  revalidatePath("/admin");
  return { ok: true };
}

/** First login (admin-created account): fill profile + replace the generated password. */
export async function completeOnboarding(_: FormState, form: FormData): Promise<FormState> {
  const user = await getCurrentUserRow();
  if (!user) redirect("/login");

  const profile = parseProfile(form);
  if ("error" in profile) return { error: profile.error };
  const pw = parseNewPassword(form);
  if ("error" in pw) return { error: pw.error };

  // The founder's "Người sáng lập" label is fixed; ignore any join month sent for them.
  if (isFounder(user.id)) profile.values.joinedSince = user.joinedSince;
  const clash = await findUserByPhone(profile.values.phone);
  if (clash && clash.id !== user.id) return { error: "Số điện thoại này đã có tài khoản khác" };

  const updated = await updateUser(user, {
    ...profile.values,
    passwordHash: await bcrypt.hash(pw.password, 10),
    isFirstLogin: "FALSE",
    tokenVersion: String(Number(user.tokenVersion || 0) + 1),
  });
  await replacedAvatarCleanup(user.avatarPublicId, profile.values.avatarPublicId);
  await startSession(updated);
  redirect("/");
}

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const user = await getCurrentUserRow();
  if (!user) redirect("/login");

  const profile = parseProfile(form);
  if ("error" in profile) return { error: profile.error };

  // The founder's "Người sáng lập" label is fixed; ignore any join month sent for them.
  if (isFounder(user.id)) profile.values.joinedSince = user.joinedSince;
  const clash = await findUserByPhone(profile.values.phone);
  if (clash && clash.id !== user.id) return { error: "Số điện thoại này đã có tài khoản khác" };

  await updateUser(user, profile.values);
  await replacedAvatarCleanup(user.avatarPublicId, profile.values.avatarPublicId);
  revalidatePath("/", "layout");
  redirect("/profile");
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const user = await getCurrentUserRow();
  if (!user) redirect("/login");

  const current = String(form.get("currentPassword") ?? "");
  if (!(await bcrypt.compare(current, user.passwordHash))) return { error: "Mật khẩu hiện tại không đúng" };
  const pw = parseNewPassword(form);
  if ("error" in pw) return { error: pw.error };
  if (pw.password === current) return { error: "Mật khẩu mới phải khác mật khẩu cũ" };

  // Bumping tokenVersion signs out every other device; this one gets a fresh cookie.
  const updated = await updateUser(user, {
    passwordHash: await bcrypt.hash(pw.password, 10),
    tokenVersion: String(Number(user.tokenVersion || 0) + 1),
  });
  await startSession(updated);
  return { ok: true, message: "Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất." };
}

async function replacedAvatarCleanup(oldId: string, newId: string) {
  if (oldId && oldId !== newId) {
    await destroyAsset(oldId).catch(() => false); // best effort: a leftover image is harmless
  }
}
