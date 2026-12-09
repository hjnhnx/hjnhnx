"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser, requireAdmin, requireUser } from "@/lib/auth";
import { addTourMember, createJoinRequest, findJoinRequest, listJoinRequests, updateJoinRequest } from "@/lib/db/joins";
import { tourHasExpenses } from "@/lib/db/expenses";
import { findOrCreateGuest, findTourById } from "@/lib/db/tours";
import { listUsers } from "@/lib/db/users";
import { guestPhone, isValidPhone, normalizePhone } from "@/lib/phone";
import { isClaim } from "@/lib/join-view";
import { toursWithPeople } from "@/lib/tour-view";
import { notify } from "@/lib/push";

const askedAdmins = (who: string, tourName: string, claim: boolean) =>
  notify(
    "admins",
    claim
      ? { title: `🙋 ${who} điểm danh`, body: `Tour ${tourName}: xin bổ sung vào danh sách.`, url: "/admin?tab=join", tag: "join-requests" }
      : { title: `🙋 Có người muốn đi ${tourName}`, body: `${who} xin tham gia tour.`, url: "/admin?tab=join", tag: "join-requests" },
  );

type Result = { error: string } | { ok: true };

function refresh(tourId: string) {
  revalidatePath(`/tours/${tourId}`);
  revalidatePath("/", "layout"); // home cards, nav badges, admin + pending tabs
}

/**
 * "Xin tham gia" an upcoming tour: a logged-in member asks as themselves; a visitor
 * (not logged in) gives a name and phone, and an admin adds them as a guest on approval.
 * "Điểm danh" a tour that has started or ended: logged-in members only, and only
 * while the tour has no expenses.
 */
export async function requestJoin(tourId: string, visitor?: { name: string; phone: string }): Promise<Result> {
  const found = (await toursWithPeople()).find((x) => x.tour.id === tourId);
  if (!found) return { error: "Tour không tồn tại hoặc đã bị xoá" };
  const claim = isClaim(found.tour);
  const inTour = new Set(found.people.map((p) => p.id));
  const requests = (await listJoinRequests()).filter((r) => r.tourId === tourId && r.status === "pending");

  const viewer = await getCurrentUser();
  const loggedIn = !!viewer && !viewer.isFirstLogin;
  if (claim) {
    if (!loggedIn) return { error: "Đăng nhập để điểm danh" };
    if (await tourHasExpenses(tourId)) return { error: "Tour đã có khoản chi, không bổ sung người được nữa" };
  }
  if (viewer && loggedIn) {
    if (viewer.role === "admin") return { error: "Admin thêm mình vào tour ở màn sửa tour" };
    if (inTour.has(viewer.id)) return { error: "Bạn đã có trong tour này" };
    if (requests.some((r) => r.userId === viewer.id)) return { error: "Bạn đã gửi yêu cầu, đang chờ admin duyệt" };
    await createJoinRequest({ tourId, userId: viewer.id, name: viewer.name, phone: viewer.phone });
    askedAdmins(viewer.name, found.tour.name, claim);
    refresh(tourId);
    return { ok: true };
  }

  const name = (visitor?.name ?? "").trim();
  const phone = normalizePhone(visitor?.phone ?? "");
  if (!name) return { error: "Vui lòng nhập tên của bạn" };
  if (name.length > 60) return { error: "Tên tối đa 60 ký tự" };
  if (!isValidPhone(phone)) return { error: "Số điện thoại không hợp lệ" };
  const users = await listUsers();
  const live = users.filter((u) => u.status === "active" && !u.mergedInto);
  if (live.some((u) => u.role !== "guest" && u.phone === phone)) {
    return { error: "Số điện thoại này đã có tài khoản. Hãy đăng nhập rồi bấm xin tham gia." };
  }
  if (live.some((u) => u.role === "guest" && guestPhone(u) === phone && inTour.has(u.id))) {
    return { error: "Số điện thoại này đã có trong danh sách tour" };
  }
  if (requests.some((r) => r.phone === phone)) return { error: "Số điện thoại này đã xin tham gia, đang chờ admin duyệt" };
  await createJoinRequest({ tourId, name, phone });
  askedAdmins(`${name} (khách)`, found.tour.name, false);
  refresh(tourId);
  return { ok: true };
}

/** The member withdraws their own pending request. */
export async function cancelJoin(id: string): Promise<Result> {
  const user = await requireUser();
  const r = await findJoinRequest(id);
  if (!r || r.userId !== user.id || r.status !== "pending") return { error: "Không tìm thấy yêu cầu đang chờ" };
  await updateJoinRequest(r, { status: "cancelled" });
  refresh(r.tourId);
  return { ok: true };
}

/** Admin: approve (adds the person to the tour) or reject (optional reason). */
export async function reviewJoin(id: string, approve: boolean, reason = ""): Promise<Result> {
  const admin = await requireAdmin();
  const r = await findJoinRequest(id);
  if (!r || r.status !== "pending") return { error: "Không tìm thấy yêu cầu đang chờ" };
  const tour = await findTourById(r.tourId);
  if (!tour) return { error: "Tour không tồn tại hoặc đã bị xoá" };
  if (tour.closedAt && (await tourHasExpenses(tour.id))) return { error: "Tour đã kết thúc và có khoản chi, không thêm người được nữa" };
  const claim = isClaim(tour);

  if (approve) {
    // A member asks as themselves; a visitor becomes a guest (reusing one with the same phone).
    const personId = r.userId || (await findOrCreateGuest({ name: r.name, phone: r.phone }, admin.id, await listUsers()));
    await addTourMember(r.tourId, personId, admin.id);
  }
  await updateJoinRequest(r, {
    status: approve ? "approved" : "rejected",
    rejectReason: approve ? "" : reason.trim().slice(0, 200),
    reviewedBy: admin.id,
    reviewedAt: new Date().toISOString(),
  });
  if (r.userId) {
    notify(
      [r.userId],
      approve
        ? claim
          ? { title: "🎉 Đã bổ sung tên bạn", body: `Bạn đã có tên trong tour ${tour.name}.`, url: `/tours/${r.tourId}` }
          : { title: "🎉 Bạn đã có tên trong tour", body: `${tour.name}: hẹn gặp trên đường nhé!`, url: `/tours/${r.tourId}` }
        : {
            title: `Chưa được duyệt tham gia ${tour.name}`,
            body: reason.trim() || "Admin chưa thể thêm bạn vào tour này.",
            url: "/pending",
          },
    );
  }
  refresh(r.tourId);
  return { ok: true };
}
