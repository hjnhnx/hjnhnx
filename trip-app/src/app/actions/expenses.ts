"use server";
import { formatVND } from "@/lib/format";
import { notify } from "@/lib/push";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireUser } from "@/lib/auth";
import { destroyAsset } from "@/lib/cloudinary";
import { createExpense, findExpenseById, listExpenses, updateExpense } from "@/lib/db/expenses";
import { canEditExpense } from "@/lib/expense-rules";
import type { FormState } from "@/lib/profile-input";
import { toursWithPeople } from "@/lib/tour-view";

type Result = { error: string } | { ok: true };

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const MAX_AMOUNT = 1_000_000_000; // 1 tỷ: guards against typos like an extra 000

/** The tour (must exist and still be open) and the ids of its people. */
async function openTour(tourId: string) {
  const found = (await toursWithPeople()).find((x) => x.tour.id === tourId);
  if (!found) return { error: "Tour không tồn tại hoặc đã bị xoá" } as const;
  if (found.tour.closedAt) return { error: "Tour đã kết thúc, không thể thay đổi chi phí" } as const;
  return { tour: found.tour, peopleIds: found.people.map((p) => p.id) } as const;
}

const canEdit = canEditExpense;

function revalidateTour(tourId: string) {
  revalidatePath(`/tours/${tourId}`);
  revalidatePath("/admin");
  revalidatePath("/", "layout"); // nav badge
}

function validReceipt(url: string, publicId: string) {
  if (!url && !publicId) return true;
  return (
    url.startsWith(`https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`) &&
    publicId.startsWith("trip-app/receipts/")
  );
}

/** Create (no id) or edit (id) an expense. */
export async function saveExpense(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  const id = str(form, "id");
  const existing = id ? await findExpenseById(id) : null;
  if (id && !existing) return { error: "Khoản chi không tồn tại hoặc đã bị xoá" };
  if (existing && !canEdit(user, existing)) return { error: "Bạn không thể sửa khoản chi này" };

  const tourId = existing?.tourId ?? str(form, "tourId");
  const t = await openTour(tourId);
  if (t.error !== undefined) return { error: t.error };
  if (!isAdmin && !t.peopleIds.includes(user.id)) return { error: "Chỉ người tham gia tour mới được thêm chi phí" };

  const title = str(form, "title");
  const amount = Number(str(form, "amount").replace(/\D/g, ""));
  const date = str(form, "date");
  const paidBy = str(form, "paidBy");
  const split = str(form, "split");
  const receiptUrl = str(form, "receiptUrl");
  const receiptPublicId = str(form, "receiptPublicId");
  let participants: string[] = [];
  try {
    participants = split === "custom" ? JSON.parse(str(form, "participants") || "[]").map(String) : [];
  } catch {
    return { error: "Danh sách người chia không hợp lệ" };
  }

  if (!title) return { error: "Vui lòng nhập nội dung khoản chi" };
  if (title.length > 100) return { error: "Nội dung tối đa 100 ký tự" };
  if (!Number.isInteger(amount) || amount <= 0) return { error: "Vui lòng nhập số tiền" };
  if (amount > MAX_AMOUNT) return { error: "Số tiền quá lớn, kiểm tra lại giúp nhé" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Vui lòng chọn ngày chi" };
  if (!t.peopleIds.includes(paidBy)) return { error: "Người trả tiền phải là người tham gia tour" };
  if (split === "custom") {
    participants = [...new Set(participants)].filter((p) => t.peopleIds.includes(p));
    if (participants.length === 0) return { error: "Chọn ít nhất 1 người cùng chịu khoản chi này" };
    // Everyone ticked = "all", so people added to the tour later are included too.
    if (participants.length === t.peopleIds.length) participants = [];
  }
  if (!validReceipt(receiptUrl, receiptPublicId)) return { error: "Ảnh hoá đơn không hợp lệ" };

  const values = {
    title,
    amount: String(amount),
    date,
    paidBy,
    participants: participants.length ? JSON.stringify(participants) : "",
    receiptUrl,
    receiptPublicId,
  };
  const now = new Date().toISOString();
  // Admin entries count immediately; a member's entry (new, or edited after a rejection) waits for review.
  const review = isAdmin
    ? { status: "approved", reviewedBy: user.id, reviewedAt: now, rejectReason: "" }
    : { status: "pending", reviewedBy: "", reviewedAt: "", rejectReason: "" };

  if (existing) {
    // An admin fixing someone's pending entry does not approve it by editing.
    const keep = isAdmin && existing.status !== "approved" ? {} : review;
    await updateExpense(existing, { ...values, ...keep });
    if (existing.receiptPublicId && existing.receiptPublicId !== receiptPublicId) {
      await destroyAsset(existing.receiptPublicId).catch(() => false);
    }
  } else {
    await createExpense({ ...values, ...review, tourId, createdBy: user.id });
  }
  if (!isAdmin) {
    notify("admins", {
      title: "💸 Khoản chi chờ duyệt",
      body: `${user.name}: ${title} · ${formatVND(amount)} (${t.tour.name})`,
      url: "/admin?tab=expenses",
      tag: "pending-expenses",
    });
  }
  revalidateTour(tourId);
  redirect(str(form, "back") === "pending" ? "/pending" : `/tours/${tourId}?tab=costs`);
}

export async function deleteExpense(id: string): Promise<Result> {
  const user = await requireUser();
  const e = await findExpenseById(id);
  if (!e) return { error: "Khoản chi không tồn tại hoặc đã bị xoá" };
  // Admins may also delete a pending or rejected entry outright.
  const adminDrops = user.role === "admin" && e.status !== "approved";
  if (!canEdit(user, e) && !adminDrops) return { error: "Bạn không thể xoá khoản chi này" };
  const t = await openTour(e.tourId);
  if (t.error !== undefined) return { error: t.error };
  await updateExpense(e, { deletedAt: new Date().toISOString() });
  if (e.receiptPublicId) await destroyAsset(e.receiptPublicId).catch(() => false);
  revalidateTour(e.tourId);
  return { ok: true };
}

/** Admin approves or rejects (with an optional reason) a pending expense. */
/** After a review: how many entries still wait, in this tour and across all open tours. */
type ReviewResult = { error: string } | { ok: true; pendingInTour: number; pendingAll: number };

export async function reviewExpense(id: string, approve: boolean, reason = ""): Promise<ReviewResult> {
  const admin = await requireAdmin();
  const e = await findExpenseById(id);
  if (!e || e.status !== "pending") return { error: "Không tìm thấy khoản chi đang chờ duyệt" };
  if (!approve && !reason.trim()) return { error: "Vui lòng nhập lý do từ chối" };
  const t = await openTour(e.tourId);
  if (t.error !== undefined) return { error: t.error };
  await updateExpense(e, {
    status: approve ? "approved" : "rejected",
    rejectReason: approve ? "" : reason.trim().slice(0, 200),
    reviewedBy: admin.id,
    reviewedAt: new Date().toISOString(),
  });
  notify(
    [e.createdBy],
    approve
      ? {
          title: "✅ Khoản chi đã được duyệt",
          body: `${e.title} · ${formatVND(Number(e.amount))} (${t.tour.name})`,
          url: `/tours/${e.tourId}?tab=costs`,
        }
      : {
          title: "❌ Khoản chi bị từ chối",
          body: `${e.title}: ${reason.trim().slice(0, 120)}. Sửa lại trong tab Chờ duyệt nhé.`,
          url: "/pending",
        },
    { except: admin.id },
  );
  // Counted from the rows read before this update, minus the one just reviewed.
  const openIds = new Set((await toursWithPeople()).filter((x) => !x.tour.closedAt).map((x) => x.tour.id));
  const stillPending = (await listExpenses()).filter((x) => x.status === "pending" && x.id !== e.id && openIds.has(x.tourId));
  revalidateTour(e.tourId);
  return {
    ok: true,
    pendingInTour: stillPending.filter((x) => x.tourId === e.tourId).length,
    pendingAll: stillPending.length,
  };
}
