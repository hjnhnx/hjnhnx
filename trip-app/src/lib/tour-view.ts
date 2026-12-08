import "server-only";
import { readTable } from "./db/sheets";
import { listTours, type TourRow } from "./db/tours";
import { listUsers, type UserRow } from "./db/users";
import { fold } from "./format";
import { guestPhone } from "./phone";
import type { PastTour, PickPerson } from "@/components/tours/TourMemberPicker";

/** Public bits of a person in a tour (safe for logged-out viewers). */
export type TourPerson = { id: string; name: string; avatarUrl: string; guest: boolean; member: boolean };

const byName = (a: { name: string }, b: { name: string }) => fold(a.name).localeCompare(fold(b.name));

function toPerson(u: UserRow): TourPerson {
  // Merged guests point at the real account (resolved by the caller); deleted members keep name only.
  return {
    id: u.id,
    name: u.name,
    avatarUrl: u.status === "active" ? u.avatarUrl : "",
    guest: u.role === "guest",
    member: u.role !== "guest" && u.status === "active",
  };
}

/** Every tour with its people, from three sheet reads. */
export async function toursWithPeople() {
  const [tours, links, users] = await Promise.all([listTours(), readTable("TourMembers"), listUsers()]);
  const userById = new Map(users.map((u) => [u.id, u]));
  const resolve = (id: string) => {
    let u = userById.get(id);
    // A guest merged into a real account shows as that account.
    for (let i = 0; u?.mergedInto && i < 5; i++) u = userById.get(u.mergedInto);
    return u;
  };
  return tours.map((t) => {
    const seen = new Set<string>();
    const people: TourPerson[] = [];
    for (const l of links) {
      if (l.tourId !== t.id) continue;
      const u = resolve(l.userId);
      if (!u || seen.has(u.id)) continue;
      seen.add(u.id);
      people.push(toPerson(u));
    }
    // Members first, then guests; each alphabetically.
    people.sort((a, b) => Number(a.guest) - Number(b.guest) || byName(a, b));
    return { tour: t, people };
  });
}

export type TourWithPeople = { tour: TourRow; people: TourPerson[] };

/** Data for the create/edit form: who can be picked, and earlier tours to copy from. */
export async function tourFormData(editingTourId?: string) {
  const [all, users] = await Promise.all([toursWithPeople(), listUsers()]);
  const pickable = users.filter((u) => !u.mergedInto && u.status === "active" && u.role !== "guest");
  const guests = users.filter((u) => !u.mergedInto && u.status === "active" && u.role === "guest");
  const people: PickPerson[] = [
    // Phones let the picker spot a "new guest" who is really a member or a known guest.
    ...pickable.sort(byName).map((u) => ({ id: u.id, name: u.name, avatarUrl: u.avatarUrl, guest: false, phone: u.phone })),
    ...guests.sort(byName).map((u) => ({ id: u.id, name: u.name, avatarUrl: "", guest: true, phone: guestPhone(u) })),
  ];
  // Editing: keep people already in the tour even if they have since left the group.
  const current = all.find((x) => x.tour.id === editingTourId);
  for (const p of current?.people ?? []) {
    if (!people.some((x) => x.id === p.id)) {
      people.push({ id: p.id, name: p.name, avatarUrl: p.avatarUrl, guest: p.guest, phone: "" });
    }
  }
  const pastTours: PastTour[] = all
    .filter((x) => x.tour.id !== editingTourId && x.people.length > 0)
    .map((x) => ({
      id: x.tour.id,
      name: x.tour.name,
      startDate: x.tour.startDate,
      endDate: x.tour.endDate,
      memberIds: x.people.map((p) => p.id),
    }));
  return { people, pastTours, current };
}

/** For the expense pages: the tour with its people, or null. */
export async function tourWithPeople(tourId: string) {
  return (await toursWithPeople()).find((x) => x.tour.id === tourId) ?? null;
}

/** Tours someone is in, newest first. */
export async function joinedTours(userId: string) {
  return (await toursWithPeople())
    .filter((t) => t.people.some((p) => p.id === userId))
    .map((t) => ({ id: t.tour.id, name: t.tour.name, startDate: t.tour.startDate }))
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
}
