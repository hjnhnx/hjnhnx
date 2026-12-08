import type { ComponentProps } from "react";
import { listUsers, isTrue, type PublicUser } from "@/lib/db/users";
import { SOS_KINDS, isSosKind } from "@/lib/sos";
import { sosContext } from "@/lib/sos-view";
import SosButton from "./SosButton";

const ago = (iso: string) => {
  const min = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000));
  return min < 1 ? "vừa xong" : min < 60 ? `${min} phút trước` : `${Math.floor(min / 60)} giờ trước`;
};

/** Props for the SOS button in the bottom nav, or null when it should not show. */
export async function sosButtonProps(user: PublicUser & { isFirstLogin?: boolean }): Promise<ComponentProps<typeof SosButton> | null> {
  if (user.isFirstLogin) return null;
  const { tour, anyOngoing, active } = await sosContext(user);
  const isAdmin = user.role === "admin";
  // Shown to the people of an ongoing tour, to admins on the days a tour is on, and to anyone
  // with an open SOS to look at. Only the tour's people can report one.
  if (!tour && !(isAdmin && anyOngoing) && active.length === 0) return null;
  // SMS fallback: admins and the group's "Dẫn đoàn" (phones known now, before any signal is lost).
  const phones = (await listUsers())
    .filter((u) => u.id !== user.id && u.status === "active" && (u.role === "admin" || isTrue(u.leader)) && u.phone)
    .map((u) => u.phone);
  const alerts = active.map((a) => ({
    id: a.id,
    icon: isSosKind(a.kind) ? SOS_KINDS[a.kind].icon : "🆘",
    text: `${a.mine ? "SOS của bạn" : a.name}: ${isSosKind(a.kind) ? SOS_KINDS[a.kind].label : a.kind}`,
    meta: `${ago(a.createdAt)}${a.helpers > 0 ? ` · ${a.helpers} người đang tới` : ""}`,
  }));
  return {
    canSend: !!tour,
    tourName: tour?.tour.name,
    myName: user.name,
    smsPhones: [...new Set(phones)],
    alerts,
  };
}
