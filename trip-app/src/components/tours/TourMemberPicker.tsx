"use client";

import { useState } from "react";
import Avatar from "@/components/Avatar";
import Sheet from "@/components/Sheet";
import { fold, formatDateRange } from "@/lib/format";
import { isValidPhone, normalizePhone } from "@/lib/phone";

export type PickPerson = { id: string; name: string; avatarUrl: string; guest: boolean; phone: string };
type NewGuest = { name: string; phone: string };
export type PastTour = { id: string; name: string; startDate: string; endDate: string; memberIds: string[] };

/**
 * Choose who is in a tour: members, existing guests, or new guests (name, optional phone).
 * Posts one hidden field "members" = {"ids": [...], "newGuests": [...]}.
 */
export default function TourMemberPicker({
  people,
  pastTours,
  defaultIds,
  defaultNewGuests = [],
}: {
  people: PickPerson[];
  pastTours: PastTour[];
  defaultIds: string[];
  defaultNewGuests?: NewGuest[]; // e.g. guest names of the place a tour is made from
}) {
  const [selected, setSelected] = useState<Set<string>>(() => new Set(defaultIds));
  const [newGuests, setNewGuests] = useState<NewGuest[]>(defaultNewGuests);
  const [q, setQ] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestPhoneInput, setGuestPhoneInput] = useState("");
  const [guestError, setGuestError] = useState<string | null>(null);
  // Phones typed for existing guests that had none: guestId → raw input.
  const [guestPhones, setGuestPhones] = useState<Record<string, string>>({});
  const [copyOpen, setCopyOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const members = people.filter((p) => !p.guest);
  const guests = people.filter((p) => p.guest);
  // Old guests are not offered for picking: only those already in this tour, copied from a
  // past tour, or typed again by name show up (and stay listed if unticked, to re-tick).
  const [shownGuestIds, setShownGuestIds] = useState<Set<string>>(
    () => new Set(guests.filter((g) => defaultIds.includes(g.id)).map((g) => g.id)),
  );
  /** Problem with a phone typed for an existing guest, or null. */
  const phoneProblem = (id: string) => {
    const raw = guestPhones[id]?.trim();
    if (!raw) return null;
    const phone = normalizePhone(raw);
    if (!isValidPhone(phone)) return "Số điện thoại không hợp lệ";
    const owner = people.find((x) => x.id !== id && x.phone === phone);
    if (owner) return `Số này đã là của ${owner.guest ? "khách" : "thành viên"} “${owner.name}”`;
    return null;
  };
  const match = (p: PickPerson) => !q || fold(p.name).includes(fold(q.trim()));
  const count = selected.size + newGuests.length;

  function toggle(id: string) {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function copyFrom(t: PastTour) {
    const known = new Set(people.map((p) => p.id));
    const ids = t.memberIds.filter((id) => known.has(id));
    const added = ids.filter((id) => !selected.has(id)).length;
    setSelected((s) => new Set([...s, ...ids]));
    setShownGuestIds((s) => new Set([...s, ...ids]));
    setCopyOpen(false);
    setNotice(`Đã thêm ${added} người từ “${t.name}”. Bỏ chọn ai không đi.`);
  }

  function addGuest() {
    const name = guestName.trim().replace(/\s+/g, " ");
    const phone = normalizePhone(guestPhoneInput);
    if (!name) return setGuestError("Nhập tên khách");
    if (phone && !isValidPhone(phone)) return setGuestError("Số điện thoại không hợp lệ (10 số, bắt đầu bằng 0)");
    setGuestError(null);
    const pick = (p: PickPerson, msg: string) => {
      setSelected((s) => new Set(s).add(p.id));
      if (p.guest) setShownGuestIds((s) => new Set(s).add(p.id));
      setNotice(msg);
    };
    // Already known (same phone, or same name when no phone): reuse instead of duplicating.
    const member = phone ? members.find((m) => m.phone === phone) : undefined;
    const guest = phone ? guests.find((g) => g.phone === phone) : guests.find((g) => fold(g.name) === fold(name));
    if (member) pick(member, `Số ${phone} là của thành viên “${member.name}”, đã chọn ${member.name}.`);
    else if (guest) pick(guest, `Đã chọn khách có sẵn “${guest.name}”${guest.phone ? ` (${guest.phone})` : ""}.`);
    else if (newGuests.some((g) => (phone ? g.phone === phone : fold(g.name) === fold(name)))) {
      return setGuestError(phone ? "Số này vừa được thêm ở trên" : "Tên này vừa được thêm ở trên");
    } else {
      setNewGuests((g) => [...g, { name, phone }]);
      setNotice(null);
    }
    setGuestName("");
    setGuestPhoneInput("");
  }

  const row = (p: PickPerson) => {
    const on = selected.has(p.id);
    return (
      <li key={p.id}>
        <button
          type="button"
          onClick={() => toggle(p.id)}
          aria-pressed={on}
          className="flex w-full items-center gap-3 px-3 py-2.5 text-left active:bg-raised"
        >
          <Avatar url={p.avatarUrl} size={36} />
          <span className="min-w-0 flex-1">
            <span className="block truncate">{p.name}</span>
            {p.guest && p.phone && <span className="block text-xs text-dim">{p.phone}</span>}
          </span>
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${
              on ? "border-ember bg-ember text-white" : "border-line"
            }`}
          >
            {on && (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={3}>
                <path d="M5 12l5 5 9-10" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </span>
        </button>
        {/* Guests saved without a phone: let the admin add it (saved with the tour). */}
        {p.guest && !p.phone && (
          <div className="px-3 pb-2.5 pl-[3.75rem]">
            <input
              type="tel"
              inputMode="tel"
              maxLength={15}
              value={guestPhones[p.id] ?? ""}
              onChange={(e) => setGuestPhones((m) => ({ ...m, [p.id]: e.target.value }))}
              onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
              placeholder="+ Thêm số điện thoại"
              aria-label={`Số điện thoại của ${p.name}`}
              className={`block w-full rounded-lg border bg-bg px-2.5 py-1.5 text-sm outline-none focus:ring-2 ${
                phoneProblem(p.id) ? "border-danger focus:ring-danger/25" : "border-line focus:border-ember focus:ring-ember/25"
              }`}
            />
            {phoneProblem(p.id) && <p className="mt-1 text-xs text-danger">{phoneProblem(p.id)}</p>}
          </div>
        )}
      </li>
    );
  };

  const shownMembers = members.filter(match);
  const shownGuests = guests.filter((g) => shownGuestIds.has(g.id) && match(g));
  const allMembersOn = members.length > 0 && members.every((m) => selected.has(m.id));

  return (
    <div className="space-y-3">
      <input
        type="hidden"
        name="members"
        value={JSON.stringify({
          ids: [...selected],
          newGuests,
          // Sent as typed; the server re-validates and reports problems.
          guestPhones: Object.fromEntries(Object.entries(guestPhones).filter(([, raw]) => raw.trim())),
        })}
      />

      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-ink/85">
          Người tham gia <span className="text-danger">*</span>
        </span>
        <span className="rounded-full bg-ember/15 px-2.5 py-0.5 text-xs font-semibold text-ember">Đã chọn {count}</span>
      </div>

      {pastTours.length > 0 && (
        <button
          type="button"
          onClick={() => setCopyOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line py-2.5 text-sm font-semibold text-gold active:bg-raised"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}>
            <rect x="9" y="9" width="11" height="11" rx="2" />
            <path d="M5 15V5a2 2 0 012-2h8" strokeLinecap="round" />
          </svg>
          Sao chép người tham gia từ tour trước
        </button>
      )}
      {notice && <p className="text-sm text-gold">{notice}</p>}

      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Tìm theo tên"
        className="block w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
      />

      <div className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
        <div className="flex items-center justify-between border-b border-line px-3 py-2 text-xs">
          <span className="font-semibold uppercase tracking-wider text-gold">Thành viên</span>
          <button
            type="button"
            className="font-semibold text-ember"
            onClick={() =>
              setSelected((s) => {
                const n = new Set(s);
                for (const m of members) {
                  if (allMembersOn) n.delete(m.id);
                  else n.add(m.id);
                }
                return n;
              })
            }
          >
            {allMembersOn ? "Bỏ chọn tất cả" : "Chọn tất cả"}
          </button>
        </div>
        {shownMembers.length ? (
          <ul className="max-h-80 divide-y divide-line overflow-y-auto">{shownMembers.map(row)}</ul>
        ) : (
          <p className="px-3 py-4 text-center text-sm text-dim">Không có thành viên nào khớp</p>
        )}

        <div className="border-y border-line px-3 py-2 text-xs font-semibold uppercase tracking-wider text-gold">
          Khách
          <span className="mt-0.5 block text-[11px] font-semibold normal-case tracking-normal text-danger">
            Sẽ tham gia cùng nhóm, chỉ cần nhập tên
            <br />
            (nên thêm số điện thoại để dễ ghép vào tài khoản khi họ đăng ký sau này)
          </span>
        </div>
        {shownGuests.length > 0 && <ul className="max-h-60 divide-y divide-line overflow-y-auto">{shownGuests.map(row)}</ul>}
        {newGuests.length > 0 && (
          <ul className="flex flex-wrap gap-2 px-3 py-2.5">
            {newGuests.map((g) => (
              <li
                key={g.phone || g.name}
                className="flex max-w-full items-center gap-1.5 rounded-full bg-ember/15 py-1 pl-4 pr-1 text-sm ring-1 ring-ember/30"
              >
                <span className="min-w-0 truncate font-medium text-ember">
                  {g.name} {g.phone && <span className="font-normal text-dim">· {g.phone}</span>}
                </span>
                <span className="shrink-0 text-xs text-dim">mới</span>
                <button
                  type="button"
                  aria-label={`Bỏ ${g.name}`}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-base text-dim active:bg-ember/20"
                  onClick={() => setNewGuests((list) => list.filter((x) => x !== g))}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="space-y-2 p-3">
          <input
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault(); // don't submit the whole tour form
            }}
            maxLength={60}
            placeholder="Tên khách"
            className="block w-full rounded-xl border border-line bg-bg px-3 py-2.5 outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
          />
          <div className="flex gap-2">
            <input
              value={guestPhoneInput}
              onChange={(e) => setGuestPhoneInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addGuest();
                }
              }}
              type="tel"
              inputMode="tel"
              maxLength={15}
              placeholder="Số điện thoại (không bắt buộc)"
              className="min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 py-2.5 outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
            />
            <button
              type="button"
              onClick={addGuest}
              disabled={!guestName.trim()}
              className="shrink-0 rounded-xl bg-raised px-4 font-semibold text-ink ring-1 ring-line disabled:opacity-50"
            >
              + Thêm
            </button>
          </div>
          {guestError && <p className="text-sm text-danger">{guestError}</p>}
        </div>
      </div>

      <Sheet open={copyOpen} onClose={() => setCopyOpen(false)} title="Sao chép từ tour">
        <p className="mt-1 text-center text-sm text-dim">Người tham gia của tour được chọn sẽ được thêm vào danh sách</p>
        <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl ring-1 ring-line">
          {pastTours.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => copyFrom(t)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-raised"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{t.name}</span>
                  <span className="text-xs text-dim">
                    {formatDateRange(t.startDate, t.endDate)} · {t.memberIds.length} người
                  </span>
                </span>
                <span className="text-faint">›</span>
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  );
}
