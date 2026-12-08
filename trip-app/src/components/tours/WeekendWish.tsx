"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { notGoing, wantToGo } from "@/app/actions/wishes";
import Sheet from "@/components/Sheet";
import WishWheel from "@/components/tours/WishWheel";
import { Alert, Button } from "@/components/ui";
import {
  NEGATIVE_HINT,
  looksLike,
  negativeAnswer,
  placeKey,
} from "@/lib/wish-match";

type Person = { id: string; name: string; avatarUrl: string };
type Group = { key: string; place: string; people: Person[] };

/** "A, B và C" with the viewer as "bạn" (listed first). */
function names(people: Person[], viewerId: string) {
  const me = people.some((p) => p.id === viewerId);
  const list = [
    ...(me ? ["bạn"] : []),
    ...people.filter((p) => p.id !== viewerId).map((p) => p.name),
  ];
  return list.length > 1
    ? `${list.slice(0, -1).join(", ")} và ${list[list.length - 1]}`
    : list[0];
}

/**
 * Home, when no tour falls on this weekend: "<tên> ơi, cuối tuần này cậu muốn đi đâu?"
 * Answers are kept across weeks; admins can turn one into a tour.
 */
export default function WeekendWish({
  viewer,
  isAdmin,
  groups,
}: {
  viewer: { id: string; name: string };
  isAdmin: boolean;
  groups: Group[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [wheel, setWheel] = useState(false);
  const [place, setPlace] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null); // key being saved
  const [, start] = useTransition();

  const typedKey = placeKey(place);
  const negative = negativeAnswer(place);
  const canSend = typedKey.length >= 2 && !negative;
  // While typing: places others already want that look like this one.
  const similar = useMemo(
    () =>
      typedKey.length >= 2 ? groups.filter((g) => looksLike(place, g.key)) : [],
    [groups, place, typedKey],
  );

  const run = (
    key: string,
    fn: () => Promise<{ error: string } | { ok: true }>,
    after?: () => void,
  ) => {
    setBusy(key);
    setError(null);
    start(async () => {
      const r = await fn();
      setBusy(null);
      if ("error" in r) return setError(r.error);
      after?.();
      router.refresh();
    });
  };
  const submit = () =>
    run(
      typedKey || "new",
      () => wantToGo(place),
      () => setPlace(""),
    );

  // "Tôi phân vân": only with 2+ places to pick from, for someone who has not picked any.
  const undecided = groups.length >= 2 && !groups.some((g) => g.people.some((p) => p.id === viewer.id));

  const listProps = {
    viewerId: viewer.id,
    isAdmin,
    busy,
    onToggle: (g: Group, joined: boolean) =>
      run(g.key, () => (joined ? notGoing(g.key) : wantToGo(g.place))),
  };

  return (
    <>
      <section className="rounded-2xl bg-gradient-to-br from-ember/20 via-surface to-gold/10 p-4 ring-1 ring-ember/30">
        <p className="text-lg font-bold leading-snug">
          {viewer.name} ơi, cuối tuần này cậu muốn đi đâu?{" "}
          <span aria-hidden>🏍️</span>
        </p>
        <div className={`mt-3 grid gap-2 ${undecided ? "grid-cols-2" : ""}`}>
          <Button onClick={() => setOpen(true)}>Trả lời</Button>
          {undecided && (
            <Button variant="secondary" onClick={() => setWheel(true)}>
              🤔 Tôi phân vân
            </Button>
          )}
        </div>

        <div className="mt-4 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-dim">
            Mọi người muốn đi{groups.length > 0 ? ` (${groups.length})` : ""}
          </h3>
          {/* About 4–5 rows tall; the rest scrolls inside, so the tours below stay in view. */}
          <WishList groups={groups} className="max-h-64" {...listProps} />
        </div>
        {!open && !wheel && error && (
          <div className="mt-2">
            <Alert>{error}</Alert>
          </div>
        )}
      </section>

      <Sheet open={wheel} onClose={() => setWheel(false)} title="Phân vân thì để vòng quay chọn" locked={!!busy}>
        <WishWheel
          options={groups.map((g) => ({ key: g.key, place: g.place }))}
          busy={!!busy}
          onConfirm={(o) => run(o.key, () => wantToGo(o.place), () => setWheel(false))}
        />
        {wheel && error && (
          <div className="mt-3">
            <Alert>{error}</Alert>
          </div>
        )}
      </Sheet>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Cuối tuần này đi đâu?"
      >
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (canSend) submit();
            }}
            className="space-y-2"
          >
            <label
              className="block text-sm font-medium text-ink/85"
              htmlFor="wish-place"
            >
              Cậu muốn đi đâu?
            </label>
            <div className="flex gap-2">
              <input
                id="wish-place"
                value={place}
                onChange={(e) => setPlace(e.target.value)}
                maxLength={60}
                placeholder="VD: Ba Vì, Lạng Sơn…"
                autoComplete="off"
                className="min-w-0 flex-1 rounded-xl border border-line bg-surface px-3.5 py-2.5 outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
              />
              <Button type="submit" disabled={!canSend || !!busy}>
                {busy && busy === typedKey ? "…" : "Gửi"}
              </Button>
            </div>
            {negative && (
              <p className="rounded-xl bg-raised px-3 py-2 text-sm text-dim ring-1 ring-line">
                {NEGATIVE_HINT}
              </p>
            )}
            {similar.map((g) => {
              const joined = g.people.some((p) => p.id === viewer.id);
              return (
                <div
                  key={g.key}
                  className="flex items-center gap-2 rounded-xl bg-gold/10 px-3 py-2 text-sm ring-1 ring-gold/30"
                >
                  <span className="min-w-0 flex-1">
                    💡{" "}
                    {joined ? (
                      <>
                        Bạn đã muốn đi <b>{g.place}</b>
                      </>
                    ) : (
                      <>
                        <b>{names(g.people, viewer.id)}</b> có vẻ cũng muốn đi{" "}
                        <b>{g.place}</b>
                      </>
                    )}
                  </span>
                  {!joined && (
                    <button
                      type="button"
                      disabled={!!busy}
                      onClick={() =>
                        run(
                          g.key,
                          () => wantToGo(g.place),
                          () => setPlace(""),
                        )
                      }
                      className="shrink-0 rounded-full bg-gold px-3 py-1 text-xs font-semibold text-black disabled:opacity-50"
                    >
                      Đồng ý
                    </button>
                  )}
                </div>
              );
            })}
          </form>

          {error && <Alert>{error}</Alert>}

          <div className="space-y-2">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-dim">
              Mọi người đang muốn đi
            </h3>
            <WishList
              groups={groups}
              className="max-h-[45dvh]"
              {...listProps}
            />
          </div>
        </div>
      </Sheet>
    </>
  );
}

/** Where people want to go, one compact row per place (scrolls inside its box). */
function WishList({
  groups,
  viewerId,
  isAdmin,
  busy,
  onToggle,
  className = "",
}: {
  groups: Group[];
  viewerId: string;
  isAdmin: boolean;
  busy: string | null;
  onToggle: (g: Group, joined: boolean) => void;
  className?: string;
}) {
  if (groups.length === 0) {
    return (
      <p className="py-2 text-center text-sm text-dim">
        Chưa có gợi ý nào. Hãy là người đầu tiên!
      </p>
    );
  }
  const anyMine = groups.some((g) => g.people.some((p) => p.id === viewerId));
  return (
    <>
      <ul
        className={`divide-y divide-line overflow-y-auto overscroll-contain rounded-xl bg-surface/80 ring-1 ring-line ${className}`}
      >
        {groups.map((g) => {
          const joined = g.people.some((p) => p.id === viewerId);
          return (
            <li key={g.key} className="flex items-center gap-2 px-3 py-2">
              <p className="min-w-0 flex-1 text-sm leading-snug">
                <span className="line-clamp-3">
                  <b>{names(g.people, viewerId)}</b> muốn đi{" "}
                  <b className="text-ember">{g.place}</b>
                </span>
              </p>
              {isAdmin && (
                <Link
                  href={`/tours/new?wish=${encodeURIComponent(g.key)}`}
                  aria-label={`Tạo tour ${g.place}`}
                  className="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold text-ember ring-1 ring-ember/40 active:bg-ember/10"
                >
                  + Tour
                </Link>
              )}
              <button
                type="button"
                disabled={!!busy}
                onClick={() => onToggle(g, joined)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold disabled:opacity-50 ${
                  joined
                    ? "bg-raised text-ink ring-1 ring-line"
                    : "bg-ember text-white"
                }`}
              >
                {busy === g.key ? "…" : joined ? "✓ Đã đồng ý" : "Đồng ý"}
              </button>
            </li>
          );
        })}
      </ul>
      {anyMine && (
        <p className="text-xs text-dim">
          Bấm “✓ Đã đồng ý” lần nữa để rút lại.
        </p>
      )}
    </>
  );
}
