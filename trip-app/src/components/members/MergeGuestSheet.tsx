"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import {
  mergeGuest,
  previewMerge,
  type MergePreview,
} from "@/app/actions/merge";
import PasswordField from "@/components/forms/PasswordField";
import Sheet from "@/components/Sheet";
import { Alert, Button } from "@/components/ui";
import { fold } from "@/lib/format";

export type MergeGuest = {
  id: string;
  name: string;
  phone: string;
  tours: string[]; /* tour names */
};

/**
 * Admin: merge a guest into a real account. Steps: pick a guest (phone matches first)
 * → see what changes → re-enter password. `approve`: the account is a pending sign-up.
 */
export default function MergeGuestSheet({
  userId,
  userName,
  userPhone,
  guests,
  approve = false,
  label,
  className = "",
}: {
  userId: string;
  userName: string;
  userPhone: string;
  guests: MergeGuest[];
  approve?: boolean;
  label: string;
  className?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<MergeGuest | null>(null);
  const [preview, setPreview] = useState<MergePreview | null>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // Same phone first, then by name.
  const sorted = [...guests].sort(
    (a, b) =>
      Number(b.phone === userPhone) - Number(a.phone === userPhone) ||
      fold(a.name).localeCompare(fold(b.name)),
  );
  const shown = q
    ? sorted.filter(
        (g) =>
          fold(g.name).includes(fold(q.trim())) || g.phone.includes(q.trim()),
      )
    : sorted;

  const reset = () => {
    setPicked(null);
    setPreview(null);
    setPassword("");
    setError(null);
  };
  const close = () => {
    setOpen(false);
    reset();
  };
  const choose = (g: MergeGuest) =>
    start(async () => {
      setPicked(g);
      setError(null);
      const r = await previewMerge(g.id, userId);
      if ("error" in r) setError(r.error);
      else setPreview(r.preview);
    });
  // One suggested guest (from the approval card): go straight to its preview.
  const openSheet = () => {
    setOpen(true);
    if (guests.length === 1) choose(guests[0]);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!picked) return;
    start(async () => {
      const r = await mergeGuest(picked.id, userId, password, approve);
      if ("error" in r) return setError(r.error);
      close();
      router.refresh();
    });
  };

  const overlap = preview?.tours.filter((t) => t.both) ?? [];

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        className={className}
        onClick={openSheet}
      >
        {label}
      </Button>
      <Sheet
        open={open}
        onClose={close}
        title={picked ? "Ghép khách" : "Chọn khách để ghép"}
        locked={pending}
      >
        {!picked ? (
          <div className="mt-3 space-y-3">
            <p className="text-center text-sm text-dim">
              Khách được chọn sẽ được ghép vào tài khoản{" "}
              <b className="text-ink">{userName}</b>
            </p>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm theo tên hoặc số điện thoại"
              className="block w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
            />
            {shown.length === 0 ? (
              <p className="py-6 text-center text-sm text-dim">
                Không có khách nào
              </p>
            ) : (
              <ul className="max-h-[50dvh] divide-y divide-line overflow-y-auto rounded-2xl ring-1 ring-line">
                {shown.map((g) => {
                  const same = !!g.phone && g.phone === userPhone;
                  return (
                    <li key={g.id} className={same ? "bg-danger/10" : ""}>
                      <button
                        type="button"
                        onClick={() => choose(g)}
                        className="flex w-full items-center gap-3 px-3.5 py-3 text-left active:bg-raised"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">
                            {g.name}
                          </span>
                          <span
                            className={`block text-xs ${same ? "font-bold text-danger" : "text-dim"}`}
                          >
                            {g.phone || "Chưa có SĐT"}
                          </span>
                          <span className="block text-xs text-gold/90">
                            {g.tours.length} tour: {g.tours.join(", ")}
                          </span>
                        </span>
                        {same && (
                          <span className="shrink-0 rounded-full bg-danger px-2 py-0.5 text-xs font-semibold text-white">
                            Trùng SĐT
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ) : (
          <form onSubmit={submit} className="mt-3 space-y-4">
            <p className="text-center">
              <b>{picked.name}</b> <span className="text-dim">→</span>{" "}
              <b className="text-gold">{userName}</b>
            </p>
            {!preview && !error && (
              <p className="text-center text-sm text-dim">Đang kiểm tra…</p>
            )}
            {preview && (
              <div className="space-y-2 rounded-2xl bg-bg/60 p-3 text-sm ring-1 ring-line">
                <p>
                  {preview.tours.length} tour:{" "}
                  <span className="text-dim">
                    {preview.tours.map((t) => t.name).join(", ") || "không có"}
                  </span>
                </p>
                <p>
                  Trả {preview.paid} khoản chi · cùng chịu {preview.shared}{" "}
                  khoản chi
                </p>
                <p className="text-dim">
                  Mọi chỗ ghi tên khách sẽ chuyển sang {userName}. Khách sẽ bị
                  ẩn khỏi danh sách.
                </p>
                {overlap.length > 0 && (
                  <p className="font-semibold text-gold">
                    ⚠ {userName} cũng đang có mặt trong:{" "}
                    {overlap.map((t) => t.name).join(", ")}. Sau khi ghép chỉ
                    còn một người, các khoản chia đều sẽ được tính lại.
                  </p>
                )}
                {approve && (
                  <p className="text-emerald-300">
                    Tài khoản đăng ký sẽ được duyệt cùng lúc.
                  </p>
                )}
              </div>
            )}
            <PasswordField
              label="Nhập mật khẩu của bạn để xác nhận"
              name="confirm-password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {error && <Alert>{error}</Alert>}
            <Button
              type="submit"
              className="w-full"
              disabled={pending || !preview || !password}
            >
              {pending && preview
                ? "Đang ghép…"
                : approve
                  ? "Duyệt và ghép"
                  : "Ghép khách"}
            </Button>
            {guests.length > 1 && (
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                disabled={pending}
                onClick={reset}
              >
                Chọn khách khác
              </Button>
            )}
          </form>
        )}
      </Sheet>
    </>
  );
}
