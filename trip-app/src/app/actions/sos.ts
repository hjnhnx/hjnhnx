"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { parseList } from "@/lib/db/places";
import { createSos, findSos, updateSos } from "@/lib/db/sos";
import { notify, sendPush } from "@/lib/push";
import { isSosKind, SOS_KINDS } from "@/lib/sos";
import { canSeeSos, isActiveSos, ongoingTourOf, sosRecipients } from "@/lib/sos-view";
import { toursWithPeople } from "@/lib/tour-view";

type Where = { lat: number; lng: number; accuracy: number } | null;
const validWhere = (w: Where) =>
  w === null ||
  (Number.isFinite(w.lat) && Number.isFinite(w.lng) && Math.abs(w.lat) <= 90 && Math.abs(w.lng) <= 180 && Number.isFinite(w.accuracy));

/** Send an SOS to the people of the sender's ongoing tour and every admin; waits so it can say how many devices got it. */
export async function sendSos(kind: string, where: Where): Promise<{ error: string } | { id: string; devices: number }> {
  const user = await requireUser();
  if (!isSosKind(kind)) return { error: "Loại sự cố không hợp lệ" };
  if (!validWhere(where)) return { error: "Vị trí không hợp lệ" };
  const tour = ongoingTourOf(user.id, await toursWithPeople());
  if (!tour) return { error: "SOS chỉ gửi được khi bạn đang trong một tour đang diễn ra" };

  const id = await createSos({
    tourId: tour.tour.id,
    userId: user.id,
    kind,
    lat: where ? where.lat.toFixed(6) : "",
    lng: where ? where.lng.toFixed(6) : "",
    accuracy: where ? String(Math.round(where.accuracy)) : "",
  });
  const k = SOS_KINDS[kind];
  const devices = await sendPush(
    await sosRecipients(tour),
    {
      title: `🆘 ${user.name}: ${k.label}`,
      body: `${tour.tour.name} · ${where ? "Bấm để xem vị trí và chỉ đường" : "Chưa lấy được vị trí, hãy gọi cho bạn ấy"}`,
      url: `/sos/${id}`,
      tag: `sos-${id}`,
      urgent: true,
    },
    { except: user.id },
  ).catch(() => 0);
  revalidatePath("/", "layout");
  return { id, devices };
}

/** "🏍 Tôi đang tới": tell the sender someone is coming. */
export async function comingToHelp(id: string): Promise<{ error: string } | { ok: true }> {
  const user = await requireUser();
  const s = await findSos(id);
  if (!s || !canSeeSos(user, s, await toursWithPeople())) return { error: "Không tìm thấy SOS" };
  if (!isActiveSos(s)) return { error: "SOS này đã kết thúc" };
  const helpers = parseList(s.helpers);
  if (s.userId === user.id || helpers.includes(user.id)) return { ok: true };
  await updateSos(s, { helpers: JSON.stringify([...helpers, user.id]) });
  notify([s.userId], {
    title: `🏍 ${user.name} đang tới chỗ bạn`,
    body: "Giữ máy, đứng ở chỗ an toàn nhé.",
    url: `/sos/${id}`,
    tag: `sos-help-${id}`,
    urgent: true,
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

/** The sender or an admin: "Đã ổn", closes the SOS and tells everyone. */
export async function resolveSos(id: string): Promise<{ error: string } | { ok: true }> {
  const user = await requireUser();
  const s = await findSos(id);
  const tours = await toursWithPeople();
  if (!s || !canSeeSos(user, s, tours)) return { error: "Không tìm thấy SOS" };
  if (s.userId !== user.id && user.role !== "admin") return { error: "Chỉ người gửi hoặc admin mới kết thúc được SOS" };
  if (s.resolvedAt) return { ok: true };
  await updateSos(s, { resolvedAt: new Date().toISOString(), resolvedBy: user.id });
  const tour = tours.find((t) => t.tour.id === s.tourId);
  if (tour) {
    notify(
      await sosRecipients(tour),
      { title: "✅ SOS đã ổn", body: `${tour.tour.name}: sự cố đã được xử lý.`, url: `/sos/${id}`, tag: `sos-${id}` },
      { except: user.id },
    );
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
