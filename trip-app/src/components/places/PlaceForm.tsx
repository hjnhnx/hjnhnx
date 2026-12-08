"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { locateLink } from "@/app/actions/geo";
import { deletePlace, savePlace } from "@/app/actions/places";
import Avatar from "@/components/Avatar";
import ConfirmSheet from "@/components/ConfirmSheet";
import SpotPicker from "@/components/SpotPicker";
import { useFormAction } from "@/components/forms/useFormAction";
import { Alert, Button, Field, SectionTitle } from "@/components/ui";
import { fold } from "@/lib/format";

export type PlaceMember = { id: string; name: string; avatarUrl: string };
export type PlaceTourOption = { id: string; name: string; dates: string };
export type PlaceDefaults = {
  id: string;
  name: string;
  date: string;
  mapUrl: string;
  memberIds: string[];
  guests: string[];
  followsTour?: string; // tour name, when the place still follows a tour
  tourId?: string; // linked tour
  lat?: string; // the place's own map pin
  lng?: string;
};

type Pin = { lat: number; lng: number; label: string };

/** Admin: add or edit a "đã ghé qua" place, and link it to a tour (its album then shows the tour's moment photos). */
export default function PlaceForm({
  members,
  tours,
  defaults,
}: {
  members: PlaceMember[];
  tours: PlaceTourOption[];
  defaults?: Partial<PlaceDefaults>;
}) {
  const router = useRouter();
  const { state, pending, onSubmit } = useFormAction(savePlace);
  const [chosen, setChosen] = useState<Set<string>>(() => new Set(defaults?.memberIds ?? []));
  const [guests, setGuests] = useState<string[]>(defaults?.guests ?? []);
  const [guestInput, setGuestInput] = useState("");
  const [q, setQ] = useState("");
  const [pin, setPin] = useState<Pin | null>(() =>
    defaults?.lat && defaults?.lng ? { lat: Number(defaults.lat), lng: Number(defaults.lng), label: "" } : null,
  );
  // The link last read for a pin (the server won't read it again), and how that went.
  const [checkedLink, setCheckedLink] = useState(defaults?.mapUrl ?? "");
  const [linkState, setLinkState] = useState<"idle" | "reading" | "failed">("idle");
  const [nameNow, setNameNow] = useState(defaults?.name ?? "");
  const readLink = async (url: string) => {
    const link = url.trim();
    if (!link || link === checkedLink || !link.startsWith("https://")) return;
    setCheckedLink(link);
    setLinkState("reading");
    const hit = await locateLink(link).catch(() => null);
    if (hit) setPin({ lat: hit.lat, lng: hit.lng, label: hit.label });
    setLinkState(hit ? "idle" : "failed");
  };
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, startDelete] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const editing = !!defaults?.id;
  const placeId = defaults?.id ?? "";
  const placeName = defaults?.name ?? "";

  const toggle = (id: string) =>
    setChosen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const addGuest = () => {
    const name = guestInput.trim();
    if (name && !guests.some((g) => fold(g) === fold(name))) setGuests([...guests, name]);
    setGuestInput("");
  };
  const shown = members.filter((m) => !q.trim() || fold(m.name).includes(fold(q.trim())));

  return (
    <>
      <form onSubmit={onSubmit} className="space-y-4 p-4">
        {editing && <input type="hidden" name="id" value={placeId} />}
        <input type="hidden" name="memberIds" value={JSON.stringify([...chosen])} />
        <input type="hidden" name="guestNames" value={JSON.stringify(guests)} />
        <input type="hidden" name="lat" value={pin ? String(pin.lat) : ""} />
        <input type="hidden" name="lng" value={pin ? String(pin.lng) : ""} />
        <input type="hidden" name="checkedLink" value={checkedLink} />

        {defaults?.followsTour && (
          <Alert kind="info">
            Địa điểm này đang tự cập nhật theo tour <b>{defaults.followsTour}</b>. Sau khi lưu, nó vẫn thuộc tour (nếu còn chọn) nhưng giữ
            đúng tên, ngày, người như bạn sửa.
          </Alert>
        )}

        <label className="block">
          <span className="mb-1 block text-sm font-medium text-ink/85">Tour liên kết</span>
          <select
            name="tourId"
            defaultValue={defaults?.tourId ?? ""}
            className="block w-full rounded-xl border border-line bg-surface px-3.5 py-3 text-base outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
          >
            <option value="">Không thuộc tour nào</option>
            {tours.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} · {t.dates}
              </option>
            ))}
          </select>
          <span className="mt-1 block text-xs text-dim">
            Album của địa điểm sẽ có ảnh khoảnh khắc của tour; các điểm cùng tour dùng chung một album.
          </span>
        </label>

        <Field
          label="Tên địa điểm"
          name="name"
          required
          maxLength={80}
          defaultValue={defaults?.name}
          onChange={(e) => setNameNow(e.target.value)}
          placeholder="VD: Đèo Gió Chân Mây"
        />
        <Field label="Ngày ghé qua" name="date" type="date" required defaultValue={defaults?.date} />
        <Field
          label="Link Google Maps"
          name="mapUrl"
          type="url"
          inputMode="url"
          defaultValue={defaults?.mapUrl}
          placeholder="https://maps.app.goo.gl/…"
          hint="Không bắt buộc. Trong Google Maps: Chia sẻ → Sao chép đường liên kết."
          onBlur={(e) => readLink(e.target.value)}
          onPaste={(e) => {
            const text = e.clipboardData.getData("text");
            setTimeout(() => readLink(text), 0);
          }}
        />

        <div className="flex items-center gap-2 rounded-xl bg-surface px-3.5 py-2.5 text-sm ring-1 ring-line">
          <span className="min-w-0 flex-1">
            {linkState === "reading" ? (
              <span className="text-dim">📍 Đang lấy vị trí từ link…</span>
            ) : pin ? (
              <>
                📍 {pin.label || "Đã ghim trên bản đồ"} ·{" "}
                <a
                  href={`https://www.google.com/maps?q=${pin.lat},${pin.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-sky-300"
                >
                  xem
                </a>
              </>
            ) : (
              <span className="text-dim">
                {linkState === "failed" ? "⚠️ Không đọc được vị trí từ link, hãy chọn tay." : "📍 Chưa có vị trí trên bản đồ"}
              </span>
            )}
          </span>
          <SpotPicker
            query={nameNow}
            current={pin ? pin.label || "vị trí hiện tại" : ""}
            title="📍 Vị trí trên bản đồ"
            hint="Chọn đúng nơi đã ghé để ghim lên bản đồ những nơi đã đi."
            onPick={(spot) => setPin(spot)}
            className="shrink-0 font-semibold text-ember"
          >
            {pin ? "Đổi" : "Chọn"}
          </SpotPicker>
        </div>

        <SectionTitle description="Chọn thành viên đã ghé, có thể nhập thêm tên khách.">
          Những ai đã ghé ({chosen.size + guests.length})
        </SectionTitle>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Tìm trong ${members.length} thành viên`}
          className="block w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
        />
        <ul className="max-h-[45dvh] divide-y divide-line overflow-y-auto rounded-2xl bg-surface ring-1 ring-line">
          {shown.map((m) => (
            <li key={m.id}>
              <label className="flex cursor-pointer items-center gap-3 px-3.5 py-2.5 active:bg-raised">
                <input type="checkbox" checked={chosen.has(m.id)} onChange={() => toggle(m.id)} className="h-5 w-5 accent-ember" />
                <Avatar url={m.avatarUrl} size={32} />
                <span className="min-w-0 flex-1 truncate">{m.name}</span>
              </label>
            </li>
          ))}
          {shown.length === 0 && <li className="px-3.5 py-4 text-center text-sm text-dim">Không tìm thấy</li>}
        </ul>

        <div className="space-y-2">
          <span className="block text-sm font-medium text-ink/85">Khách (chỉ cần tên)</span>
          <div className="flex gap-2">
            <input
              value={guestInput}
              onChange={(e) => setGuestInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addGuest();
                }
              }}
              maxLength={60}
              placeholder="Tên khách"
              className="min-w-0 flex-1 rounded-xl border border-line bg-surface px-3.5 py-2.5 outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
            />
            <Button type="button" variant="secondary" onClick={addGuest} disabled={!guestInput.trim()}>
              Thêm
            </Button>
          </div>
          {guests.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {guests.map((g) => (
                <span key={g} className="inline-flex items-center gap-1 rounded-full bg-raised py-1 pl-3 pr-1 text-sm ring-1 ring-line">
                  {g}
                  <button
                    type="button"
                    aria-label={`Bỏ ${g}`}
                    onClick={() => setGuests(guests.filter((x) => x !== g))}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-dim active:bg-line"
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {state.error && <Alert>{state.error}</Alert>}
        <Button type="submit" className="w-full" disabled={pending || deleting}>
          {pending ? "Đang lưu…" : editing ? "Lưu thay đổi" : "Thêm địa điểm"}
        </Button>
        {editing && (
          <Button type="button" variant="ghost" className="w-full !text-danger" onClick={() => setConfirmDelete(true)}>
            Xoá địa điểm
          </Button>
        )}
        {deleteError && <Alert>{deleteError}</Alert>}
      </form>
      {editing && (
        <ConfirmSheet
          open={confirmDelete}
          title="Xoá địa điểm?"
          message={<>{placeName} sẽ bị xoá khỏi trang Đã ghé qua.</>}
          confirmLabel="Xoá"
          danger
          pending={deleting}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() =>
            startDelete(async () => {
              const r = await deletePlace(placeId);
              setConfirmDelete(false);
              if ("error" in r) return setDeleteError(r.error);
              router.replace("/places");
              router.refresh();
            })
          }
        />
      )}
    </>
  );
}
