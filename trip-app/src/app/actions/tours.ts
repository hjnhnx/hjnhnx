"use server";

import { createPlace, findPlaceById, updatePlace } from "@/lib/db/places";
import { markWishUsed } from "@/lib/db/wishes";
import { isValidFormation, parseFormation, type Bike } from "@/lib/formation";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { getCurrentUserRow, requireAdmin } from "@/lib/auth";
import { destroyAsset } from "@/lib/cloudinary";
import { listExpenses, tourHasExpenses } from "@/lib/db/expenses";
import {
  createTour,
  findOrCreateGuest,
  findTourById,
  listTourMemberIds,
  setTourMembers,
  slugTag,
  uniqueTag,
  updateTour,
} from "@/lib/db/tours";
import { listUsers, updateUser, type UserRow } from "@/lib/db/users";
import { guestPhone, isValidPhone, normalizePhone } from "@/lib/phone";
import type { FormState } from "@/lib/profile-input";
import { tourFormData, toursWithPeople } from "@/lib/tour-view";
import { formatDateRange, todayVN } from "@/lib/format";
import { notify } from "@/lib/push";
import { drawPicture } from "@/lib/ai-art";
import { posterArtPrompt } from "@/lib/tour-prompts";

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

function validCover(url: string, publicId: string) {
  if (!url && !publicId) return true;
  return (
    url.startsWith(`https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`) &&
    publicId.startsWith("trip-app/covers/")
  );
}

/** Members field posted by TourMemberPicker: chosen user ids + names of new guests. */
function parseMembers(raw: string) {
  try {
    const v = JSON.parse(raw);
    const ids = Array.isArray(v.ids) ? v.ids.map(String) : [];
    const newGuests: { name: string; phone: string }[] = Array.isArray(v.newGuests)
      ? v.newGuests.map((g: { name?: unknown; phone?: unknown }) => ({
          name: String(g?.name ?? "")
            .trim()
            .replace(/\s+/g, " "),
          phone: normalizePhone(String(g?.phone ?? "")),
        }))
      : [];
    const guestPhones: Record<string, string> =
      v.guestPhones && typeof v.guestPhones === "object"
        ? Object.fromEntries(Object.entries(v.guestPhones).map(([id, p]) => [id, normalizePhone(String(p ?? "").trim())]))
        : {};
    return { ids: [...new Set<string>(ids)], newGuests, guestPhones };
  } catch {
    return { ids: [], newGuests: [], guestPhones: {} as Record<string, string> };
  }
}

/** Check the posted people of a tour (see parseMembers) before anything is saved. */
type CheckedMembers = {
  ids: string[];
  newGuests: { name: string; phone: string }[];
  phoneUpdates: { guest: UserRow; phone: string }[];
  users: UserRow[];
};

async function checkMembers(raw: string, existingTourId?: string): Promise<{ error: string } | CheckedMembers> {
  const members = parseMembers(raw);
  for (const g of members.newGuests) {
    if (!g.name) return { error: "Vui lòng nhập tên khách" };
    if (g.name.length > 60) return { error: "Tên khách tối đa 60 ký tự" };
    if (g.phone && !isValidPhone(g.phone)) return { error: `Số điện thoại của khách “${g.name}” không hợp lệ` };
  }

  // Only people who can be in a tour: active members and guests.
  const users = await listUsers();

  // Phones added for existing guests that had none (checked before anything is saved).
  const phoneUpdates: { guest: UserRow; phone: string }[] = [];
  for (const [gid, phone] of Object.entries(members.guestPhones)) {
    const guest = users.find((u) => u.id === gid && u.role === "guest" && !u.mergedInto);
    if (!guest || guestPhone(guest)) continue; // only fills a missing phone
    if (!isValidPhone(phone)) return { error: `Số điện thoại của khách “${guest.name}” không hợp lệ` };
    const owner = users.find(
      (u) => u.id !== gid && !u.mergedInto && u.status === "active" && (u.role === "guest" ? guestPhone(u) : u.phone) === phone,
    );
    if (owner) return { error: `Số ${phone} đã là của “${owner.name}”, không gán cho khách “${guest.name}” được` };
    phoneUpdates.push({ guest, phone });
  }
  const allowed = new Set(
    users.filter((u) => !u.mergedInto && u.status === "active" && ["admin", "member", "guest"].includes(u.role)).map((u) => u.id),
  );
  // Someone removed from the group after being added keeps their place in old tours.
  const kept = new Set(existingTourId ? await listTourMemberIds(existingTourId) : []);
  const ids = members.ids.filter((uid) => allowed.has(uid) || kept.has(uid));
  if (ids.length + members.newGuests.length === 0) return { error: "Tour cần ít nhất 1 người tham gia" };
  return { ids, newGuests: members.newGuests, phoneUpdates, users };
}

/** Write a checked people list: new guests are created, missing guest phones filled. */
async function saveMembers(tourId: string, p: CheckedMembers, adminId: string) {
  const guestIds: string[] = [];
  for (const g of p.newGuests) guestIds.push(await findOrCreateGuest(g, adminId, p.users));
  await setTourMembers(tourId, [...new Set([...p.ids, ...guestIds])], adminId);
  for (const { guest, phone } of p.phoneUpdates) await updateUser(guest, { phone });
}

/** Create (no id) or update (id) a tour, including its member list. */
export async function saveTour(_: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = str(form, "id");
  const existing = id ? await findTourById(id) : null;
  if (id && !existing) return { error: "Tour không tồn tại hoặc đã bị xoá" };
  // A closed tour stays editable (e.g. to add forgotten members) until it has expenses.
  if (existing?.closedAt && (await tourHasExpenses(existing.id))) {
    return { error: "Tour đã kết thúc và có khoản chi, không thể sửa nữa" };
  }

  const name = str(form, "name");
  const location = str(form, "location");
  const description = str(form, "description");
  const startDate = str(form, "startDate");
  const endDate = str(form, "endDate") || startDate;
  const coverUrl = str(form, "coverUrl");
  const coverPublicId = str(form, "coverPublicId");
  const tagInput = str(form, "tag").toLowerCase().replace(/^#/, "");

  if (!name) return { error: "Vui lòng nhập tên tour" };
  if (name.length > 80) return { error: "Tên tour tối đa 80 ký tự" };
  if (location.length > 80) return { error: "Địa điểm tối đa 80 ký tự" };
  if (description.length > 2000) return { error: "Mô tả tối đa 2000 ký tự" };
  if (!isDate(startDate)) return { error: "Vui lòng chọn ngày bắt đầu" };
  if (!isDate(endDate)) return { error: "Ngày kết thúc không hợp lệ" };
  if (endDate < startDate) return { error: "Ngày kết thúc không được trước ngày bắt đầu" };
  // Made from a "đã ghé qua" place (not linked to a tour yet): that place becomes the tour's place.
  const fromPlaceId = existing ? "" : str(form, "fromPlace");
  const fromPlace = fromPlaceId ? await findPlaceById(fromPlaceId) : null;
  if (fromPlaceId && (!fromPlace || fromPlace.tourId)) return { error: "Địa điểm không còn hoặc đã có tour" };
  // Cover: required, except a tour made from a place (logo) and a tour that still has none.
  const coverOptional = existing ? !existing.coverUrl : !!fromPlace;
  if ((!coverUrl || !coverPublicId) && !coverOptional) return { error: "Vui lòng chọn ảnh bìa/poster" };
  if (!validCover(coverUrl, coverPublicId)) return { error: "Ảnh bìa/poster không hợp lệ" };
  if (tagInput && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(tagInput)) {
    return { error: "Tag chỉ gồm chữ thường không dấu, số và dấu gạch ngang, ví dụ dalat-2026" };
  }
  if (tagInput.length > 50) return { error: "Tag tối đa 50 ký tự" };

  const people = await checkMembers(str(form, "members"), existing?.id);
  if ("error" in people) return people;

  // Tag: keep the admin's edit, else keep the current one, else generate from name + year.
  const tag = await uniqueTag(tagInput || existing?.tag || slugTag(name, startDate), existing?.id);
  if (tagInput && tag !== tagInput) return { error: `Tag #${tagInput} đã được tour khác dùng` };

  const values = { name, location, description, startDate, endDate, coverUrl, coverPublicId, tag };
  let tourId: string;
  if (existing) {
    await updateTour(existing, values);
    if (existing.coverPublicId && existing.coverPublicId !== coverPublicId) {
      await destroyAsset(existing.coverPublicId).catch(() => false);
    }
    tourId = existing.id;
  } else {
    tourId = (await createTour({ ...values, createdBy: admin.id })).id!;
    const wishKey = str(form, "wishKey");
    if (wishKey) await markWishUsed(wishKey, tourId);
  }

  await saveMembers(tourId, people, admin.id);
  // Every new tour gets its "đã ghé qua" place, which follows the tour (name, end date, people).
  if (!existing) {
    if (fromPlace) await updatePlace(fromPlace, { tourId, detached: "" });
    else await createPlace({ tourId, createdBy: admin.id });
  }

  // A new tour that has not ended yet: tell everyone.
  if (!existing && endDate >= todayVN()) {
    notify(
      "everyone",
      {
        title: `🏍️ Tour mới: ${name}`,
        body: [formatDateRange(startDate, endDate), location].filter(Boolean).join(" · ") + ". Vào xem ngay nhé!",
        url: `/tours/${tourId}`,
        tag: `tour-${tourId}`,
      },
      { except: admin.id },
    );
  }

  revalidatePath("/", "layout");
  redirect(`/tours/${tourId}`);
}

/** A tour's poster picture drawn by the image AI (admins): the scene only, the app writes the words over it. */
export async function drawTourPoster(tourId: string): Promise<{ image: string } | { error: string }> {
  await requireAdmin();
  const tour = await findTourById(tourId);
  if (!tour) return { error: "Tour không tồn tại hoặc đã bị xoá" };
  const people = (await listTourMemberIds(tour.id)).length;
  const bikes = parseFormation(tour.formation).length || Math.max(1, Math.ceil(people / 2));
  return drawPicture(posterArtPrompt(tour.location, bikes, people));
}

/** A new cover for a tour (an AI poster just uploaded): only the picture changes, even on a closed tour. */
export async function setTourCover(tourId: string, coverUrl: string, coverPublicId: string): Promise<{ error?: string }> {
  await requireAdmin();
  const tour = await findTourById(tourId);
  if (!tour) return { error: "Tour không tồn tại hoặc đã bị xoá" };
  if (!coverUrl || !coverPublicId || !validCover(coverUrl, coverPublicId)) return { error: "Ảnh bìa không hợp lệ" };
  await updateTour(tour, { coverUrl, coverPublicId });
  if (tour.coverPublicId && tour.coverPublicId !== coverPublicId) await destroyAsset(tour.coverPublicId).catch(() => false);
  revalidatePath("/", "layout");
  return {};
}

/** Who can be picked for a tour, loaded when the home page's "Thêm người" sheet opens. */
export async function tourPickerData(tourId: string) {
  await requireAdmin();
  const { people, pastTours } = await tourFormData(tourId);
  return { people, pastTours };
}

/** Change only who is in a tour, from the home page: tours without expenses only. */
export async function saveTourPeople(tourId: string, members: string): Promise<{ error: string } | { ok: true }> {
  const admin = await requireAdmin();
  const tour = await findTourById(String(tourId));
  if (!tour) return { error: "Tour không tồn tại hoặc đã bị xoá" };
  if (await tourHasExpenses(tour.id)) return { error: "Tour đã có khoản chi, hãy sửa người tham gia trong trang sửa tour" };
  const people = await checkMembers(String(members ?? ""), tour.id);
  if ("error" in people) return people;
  await saveMembers(tour.id, people, admin.id);
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Re-check the acting admin's password (for irreversible actions). */
async function checkPassword(password: string) {
  await requireAdmin();
  const actor = await getCurrentUserRow();
  if (!actor) return { error: "Phiên đăng nhập đã hết hạn" } as const;
  if (!password || !(await bcrypt.compare(password, actor.passwordHash))) return { error: "Mật khẩu không đúng" } as const;
  return { actor } as const;
}

/**
 * Close a tour for good: members and expenses freeze, moments can still be posted.
 * There is no reopen. Requires the admin's password.
 */
export async function closeTour(id: string, password: string): Promise<{ error: string } | { ok: true }> {
  const check = await checkPassword(password);
  if (check.error !== undefined) return { error: check.error };
  const tour = await findTourById(id);
  if (!tour) return { error: "Tour không tồn tại hoặc đã bị xoá" };
  if (tour.closedAt) return { error: "Tour đã được xác nhận kết thúc trước đó" };
  const pending = (await listExpenses(id)).filter((e) => e.status === "pending").length;
  if (pending) return { error: `Còn ${pending} khoản chi chờ duyệt. Hãy duyệt hoặc từ chối trước khi xác nhận kết thúc tour.` };
  await updateTour(tour, { closedAt: new Date().toISOString(), closedBy: check.actor.id });
  const people = (await toursWithPeople()).find((x) => x.tour.id === id)?.people ?? [];
  notify(
    people.filter((p) => p.member).map((p) => p.id),
    {
      title: `🏁 ${tour.name} đã chốt tổng kết`,
      body: "Vào xem bạn cần chuyển hoặc nhận bao nhiêu nhé.",
      url: `/tours/${id}?tab=summary`,
      tag: `close-${id}`,
    },
    { except: check.actor.id },
  );
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Soft delete: the row stays (expenses/moments keep a valid tourId) but it disappears everywhere. */
export async function deleteTour(id: string, password: string): Promise<{ error: string } | undefined> {
  const check = await checkPassword(password);
  if (check.error !== undefined) return { error: check.error };
  const tour = await findTourById(id);
  if (!tour) return { error: "Tour không tồn tại hoặc đã bị xoá" };
  await updateTour(tour, { deletedAt: new Date().toISOString() });
  revalidatePath("/", "layout");
  redirect("/");
}

/** Admin: save the riding order and who rides with whom ("Đội hình"). */
export async function saveFormation(tourId: string, bikes: Bike[]): Promise<{ error: string } | { ok: true }> {
  await requireAdmin();
  const tour = await findTourById(tourId);
  if (!tour) return { error: "Tour không tồn tại hoặc đã bị xoá" };
  const clean = parseFormation(JSON.stringify(bikes));
  const found = (await toursWithPeople()).find((x) => x.tour.id === tourId);
  const people = (found?.people ?? []).map((p) => p.id); // merged guests resolved, as shown on the page
  if (!isValidFormation(clean, people)) return { error: "Danh sách tour vừa thay đổi, vui lòng tải lại trang và xếp lại" };
  await updateTour(tour, { formation: JSON.stringify(clean) });
  revalidatePath(`/tours/${tourId}`);
  return { ok: true };
}
