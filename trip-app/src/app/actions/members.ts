"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { getCurrentUserRow, requireAdmin } from "@/lib/auth";
import { destroyAsset } from "@/lib/cloudinary";
import { createUser, findUserById, findUserByPhone, isTrue, updateUser, type UserRow } from "@/lib/db/users";
import { generatePassword } from "@/lib/password";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { isFounder, isSuperAdmin } from "@/lib/roles";

export type Credentials = { name: string; phone: string; password: string };
type Result = { error: string } | { ok: true; credentials: Credentials };

function isMember(u: UserRow | null): u is UserRow {
  return !!u && u.role !== "guest" && u.status === "active" && !u.mergedInto;
}

/**
 * Who may reset/delete whom: never yourself, never the owner account, and only the
 * owner may act on another admin (otherwise any admin could remove the others).
 */
function canManage(actorId: string, target: UserRow) {
  if (target.id === actorId || isSuperAdmin(target.id)) return false;
  return target.role !== "admin" || isSuperAdmin(actorId);
}

/** Admin adds a member with just name + phone; returns a one-time generated password. */
export async function addMember(input: { name: string; phone: string }): Promise<Result> {
  const admin = await requireAdmin();
  const name = input.name.trim();
  const phone = normalizePhone(input.phone);
  if (!name) return { error: "Vui lòng nhập tên" };
  if (name.length > 60) return { error: "Tên tối đa 60 ký tự" };
  if (!isValidPhone(phone)) return { error: "Số điện thoại không hợp lệ (10 số, bắt đầu bằng 0)" };

  const existing = await findUserByPhone(phone);
  if (existing && existing.status === "pending") {
    return { error: "Số này đã tự đăng ký và đang chờ duyệt. Hãy duyệt ở mục Duyệt." };
  }
  if (existing && existing.status === "active") return { error: `Số này đã là thành viên: ${existing.name}` };

  const password = generatePassword();
  const now = new Date().toISOString();
  await createUser({
    name,
    phone,
    passwordHash: await bcrypt.hash(password, 10),
    role: "member",
    status: "active",
    isFirstLogin: "TRUE", // must fill profile + set own password on first login
    createdBy: admin.id,
    approvedBy: admin.id,
    approvedAt: now,
  });
  revalidatePath("/members");
  return { ok: true, credentials: { name, phone, password } };
}

/** New random password; the member must set their own on next login. Signs out their devices. */
export async function resetMemberPassword(userId: string): Promise<Result> {
  const admin = await requireAdmin();
  if (userId === admin.id) return { error: "Hãy dùng Đổi mật khẩu trong Hồ sơ để đổi mật khẩu của chính bạn" };
  const user = await findUserById(userId);
  if (!isMember(user)) return { error: "Không tìm thấy thành viên" };
  if (!canManage(admin.id, user)) return { error: "Bạn không có quyền đặt lại mật khẩu cho admin này" };

  const password = generatePassword();
  await updateUser(user, {
    passwordHash: await bcrypt.hash(password, 10),
    isFirstLogin: "TRUE",
    tokenVersion: String(Number(user.tokenVersion || 0) + 1),
  });
  revalidatePath(`/members/${userId}`);
  return { ok: true, credentials: { name: user.name, phone: user.phone, password } };
}

/**
 * Soft delete: the row stays so past tours/expenses still resolve the name,
 * but the account can no longer log in and its avatar is removed.
 */
export async function deleteMember(userId: string, password: string): Promise<{ error: string } | { ok: true }> {
  const admin = await requireAdmin();
  const actor = await getCurrentUserRow();
  if (!actor) return { error: "Phiên đăng nhập đã hết hạn" };
  if (!password || !(await bcrypt.compare(password, actor.passwordHash))) return { error: "Mật khẩu không đúng" };
  if (userId === admin.id) return { error: "Bạn không thể tự xoá chính mình" };
  const user = await findUserById(userId);
  if (!isMember(user)) return { error: "Không tìm thấy thành viên" };
  if (!canManage(admin.id, user)) return { error: "Bạn không có quyền xoá admin này" };

  await updateUser(user, {
    status: "deleted",
    tokenVersion: String(Number(user.tokenVersion || 0) + 1),
    avatarUrl: "",
    avatarPublicId: "",
  });
  if (user.avatarPublicId) await destroyAsset(user.avatarPublicId).catch(() => false);
  revalidatePath("/members");
  revalidatePath("/", "layout");
  return { ok: true };
}

/**
 * Grant (any admin) or revoke (owner only) admin rights. Both require the acting
 * admin to re-enter their own password.
 */
export async function setAdminRole(
  userId: string,
  makeAdmin: boolean,
  password: string,
): Promise<{ error: string } | { ok: true }> {
  await requireAdmin();
  const actor = await getCurrentUserRow();
  if (!actor) return { error: "Phiên đăng nhập đã hết hạn" };
  if (!password || !(await bcrypt.compare(password, actor.passwordHash))) return { error: "Mật khẩu không đúng" };

  const user = await findUserById(userId);
  if (!isMember(user) || user.id === actor.id) return { error: "Không tìm thấy thành viên" };

  if (makeAdmin) {
    if (user.role === "admin") return { error: `${user.name} đã là admin` };
    await updateUser(user, { role: "admin" });
  } else {
    if (!isSuperAdmin(actor.id)) return { error: "Chỉ chủ nhóm mới được gỡ quyền admin" };
    if (isSuperAdmin(user.id)) return { error: "Không thể gỡ quyền của chủ nhóm" };
    if (user.role !== "admin") return { error: `${user.name} không phải admin` };
    await updateUser(user, { role: "member" });
  }
  revalidatePath("/members");
  revalidatePath(`/members/${userId}`);
  return { ok: true };
}

/**
 * Any admin gives or takes back the "Dẫn đoàn" badge: an honour shown next to the
 * name, with no extra rights. Asks for the acting admin's password, like admin rights.
 */
export async function setLeader(
  userId: string,
  leader: boolean,
  password: string,
): Promise<{ error: string } | { ok: true }> {
  await requireAdmin();
  const actor = await getCurrentUserRow();
  if (!actor) return { error: "Phiên đăng nhập đã hết hạn" };
  if (!password || !(await bcrypt.compare(password, actor.passwordHash))) return { error: "Mật khẩu không đúng" };

  const user = await findUserById(userId);
  if (!isMember(user) || user.id === actor.id) return { error: "Không tìm thấy thành viên" };
  if (isTrue(user.leader) === leader) {
    return { error: leader ? `${user.name} đã là Dẫn đoàn` : `${user.name} không có danh hiệu Dẫn đoàn` };
  }
  await updateUser(user, { leader: leader ? "TRUE" : "" });
  revalidatePath("/members");
  revalidatePath(`/members/${userId}`);
  return { ok: true };
}

/** Admin sets the month a member joined Ride or Die ("YYYY-MM", or "" to clear). */
export async function setMemberJoinedSince(
  userId: string,
  value: string,
): Promise<{ error: string } | { ok: true }> {
  await requireAdmin();
  const v = value.trim();
  if (v && !/^\d{4}-(0[1-9]|1[0-2])$/.test(v)) return { error: "Thời điểm tham gia không hợp lệ" };
  if (v && v > new Date().toISOString().slice(0, 7)) return { error: "Thời điểm tham gia không thể ở tương lai" };
  if (isFounder(userId)) return { error: "Người sáng lập không có thời điểm tham gia để sửa" };
  const user = await findUserById(userId);
  if (!isMember(user)) return { error: "Không tìm thấy thành viên" };
  await updateUser(user, { joinedSince: v });
  revalidatePath("/members");
  revalidatePath(`/members/${userId}`);
  return { ok: true };
}
