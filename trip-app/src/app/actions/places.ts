"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { locateMapLink, mapsLinkFor } from "@/lib/geo";
import { createPlace, findPlaceById, parseList, updatePlace } from "@/lib/db/places";
import { findTourById } from "@/lib/db/tours";
import { listUsers } from "@/lib/db/users";
import type { FormState } from "@/lib/profile-input";

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

function validMapUrl(url: string) {
  if (!url) return true;
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Create (no id) or edit a place, optionally linked to a tour (one tour can have many places).
 * A saved place keeps what was typed here: a place that followed its tour stops following.
 */
export async function savePlace(_: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = str(form, "id");
  const existing = id ? await findPlaceById(id) : null;
  if (id && !existing) return { error: "Địa điểm không tồn tại hoặc đã bị xoá" };

  const name = str(form, "name");
  const date = str(form, "date");
  const mapUrl = str(form, "mapUrl");
  const memberIds = [...new Set(parseList(str(form, "memberIds")))];
  const guestNames = [
    ...new Set(
      parseList(str(form, "guestNames"))
        .map((n) => n.trim())
        .filter(Boolean),
    ),
  ];

  if (!name) return { error: "Vui lòng nhập tên địa điểm" };
  if (name.length > 80) return { error: "Tên địa điểm tối đa 80 ký tự" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Vui lòng chọn ngày ghé qua" };
  if (!validMapUrl(mapUrl)) return { error: "Link Google Maps phải bắt đầu bằng https://" };
  if (guestNames.some((n) => n.length > 60)) return { error: "Tên khách tối đa 60 ký tự" };
  if (guestNames.length > 50) return { error: "Tối đa 50 khách" };
  const tourId = str(form, "tourId");
  if (tourId && !(await findTourById(tourId))) return { error: "Tour không tồn tại hoặc đã bị xoá" };
  const members = new Set((await listUsers()).filter((u) => u.role !== "guest").map((u) => u.id));
  if (memberIds.some((m) => !members.has(m))) return { error: "Danh sách thành viên không hợp lệ" };

  // Map pin: as sent by the form (kept, read from the link there, or picked by hand). A link that
  // changed and that the form didn't get to read is read here; a pin with no link gets one.
  let lat = Number(str(form, "lat"));
  let lng = Number(str(form, "lng"));
  let hasPin = !!str(form, "lat") && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  if (mapUrl && mapUrl !== (existing?.mapUrl ?? "") && mapUrl !== str(form, "checkedLink")) {
    const hit = await locateMapLink(mapUrl).catch(() => null);
    if (hit) [lat, lng, hasPin] = [hit.lat, hit.lng, true];
  }
  const pinMoved = hasPin && (String(lat) !== (existing?.lat ?? "") || String(lng) !== (existing?.lng ?? ""));
  const link = mapUrl || (pinMoved ? mapsLinkFor(lat, lng) : "");

  const values = {
    name,
    date,
    mapUrl: link,
    lat: hasPin ? String(lat) : "",
    lng: hasPin ? String(lng) : "",
    memberIds: JSON.stringify(memberIds),
    guestNames: JSON.stringify(guestNames),
    tourId,
    detached: tourId ? "TRUE" : "", // linked, with its own name, day and people
  };
  if (existing) await updatePlace(existing, values);
  else await createPlace({ ...values, createdBy: admin.id });
  revalidatePath("/places");
  redirect("/places");
}

export async function deletePlace(id: string): Promise<{ error: string } | { ok: true }> {
  await requireAdmin();
  const p = await findPlaceById(id);
  if (!p) return { error: "Địa điểm không tồn tại hoặc đã bị xoá" };
  await updatePlace(p, { deletedAt: new Date().toISOString() });
  revalidatePath("/places");
  return { ok: true };
}
