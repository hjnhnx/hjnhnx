"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { notGoing, wantToGo } from "@/app/actions/wishes";
import Avatar from "@/components/Avatar";
import Sheet from "@/components/Sheet";
import { Alert, Button } from "@/components/ui";
import { NEGATIVE_HINT, looksLike, negativeAnswer, placeKey } from "@/lib/wish-match";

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
  // "answer": input + list; "list": just see where everyone wants to go.
  const [open, setOpen] = useState<"answer" | "list" | null>(null);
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
  const mine = groups.filter((g) => g.people.some((p) => p.id === viewer.id));
  const top = groups[0];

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

  return (
    <>
      <section className="rounded-2xl bg-gradient-to-br from-ember/20 via-surface to-gold/10 p-4 ring-1 ring-ember/30">
        <p className="text-lg font-bold leading-snug">
          {viewer.name} ơi, cuối tuần này cậu muốn đi đâu?{" "}
          <span aria-hidden>🏍️</span>
        </p>
        <p className="mt-1 text-sm text-dim">
          {mine.length > 0
            ? `Bạn đang muốn đi: ${mine.map((g) => g.place).join(", ")}.`
            : top
              ? `${names(top.people, viewer.id)} muốn đi ${top.place}${groups.length > 1 ? `, và ${groups.length - 1} gợi ý khác` : ""}.`
              : "Cuối tuần này chưa có tour nào. Gợi ý một điểm đến cho cả nhóm nhé!"}
        </p>
        <Button className="mt-3 w-full" onClick={() => setOpen("answer")}>
          Trả lời
        </Button>
        <Button
          variant="secondary"
          className="mt-2 w-full"
          onClick={() => setOpen("list")}
        >
          👀 Xem mọi người muốn đi đâu
          {groups.length > 0 ? ` (${groups.length})` : ""}
        </Button>
      </section>

      <Sheet
        open={!!open}
        onClose={() => setOpen(null)}
        title={
          open === "list" ? "Mọi người muốn đi đâu?" : "Cuối tuần này đi đâu?"
        }
      >
        <div className="space-y-4">
          {open === "answer" && (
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
                <p className="rounded-xl bg-raised px-3 py-2 text-sm text-dim ring-1 ring-line">{NEGATIVE_HINT}</p>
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
          )}

          {error && <Alert>{error}</Alert>}

          <div className="space-y-2">
            {open === "answer" && (
              <h3 className="text-sm font-semibold uppercase tracking-wider text-dim">
                Mọi người đang muốn đi
              </h3>
            )}
            {groups.length === 0 ? (
              <p className="py-4 text-center text-sm text-dim">
                Chưa có gợi ý nào.{" "}
                {open === "list" ? <>Bấm <AnswerLink onClick={() => setOpen("answer")} /> để là người đầu tiên!</> : "Hãy là người đầu tiên!"}
              </p>
            ) : (
              <ul className="max-h-[50dvh] space-y-2 overflow-y-auto">
                {groups.map((g) => {
                  const joined = g.people.some((p) => p.id === viewer.id);
                  return (
                    <li
                      key={g.key}
                      className="rounded-2xl bg-surface p-3 ring-1 ring-line"
                    >
                      <p className="text-sm">
                        Cuối tuần này <b>{names(g.people, viewer.id)}</b> muốn
                        đi <b className="text-ember">{g.place}</b>
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="flex min-w-0 flex-1 -space-x-2">
                          {g.people.slice(0, 6).map((p) => (
                            <span
                              key={p.id}
                              className="rounded-full ring-2 ring-surface"
                            >
                              <Avatar url={p.avatarUrl} size={24} />
                            </span>
                          ))}
                          {g.people.length > 6 && (
                            <span className="pl-3 text-xs text-dim">
                              +{g.people.length - 6}
                            </span>
                          )}
                        </div>
                        {isAdmin && (
                          <Link
                            href={`/tours/new?wish=${encodeURIComponent(g.key)}`}
                            className="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold text-ember ring-1 ring-ember/40 active:bg-ember/10"
                          >
                            + Tạo tour
                          </Link>
                        )}
                        <button
                          type="button"
                          disabled={!!busy}
                          onClick={() =>
                            run(g.key, () =>
                              joined ? notGoing(g.key) : wantToGo(g.place),
                            )
                          }
                          className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${
                            joined
                              ? "bg-raised text-ink ring-1 ring-line"
                              : "bg-ember text-white"
                          }`}
                        >
                          {busy === g.key
                            ? "…"
                            : joined
                              ? "✓ Đã đồng ý"
                              : "Đồng ý"}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {groups.some((g) => g.people.some((p) => p.id === viewer.id)) && (
              <p className="text-xs text-dim">
                Bấm “✓ Đã đồng ý” lần nữa để rút lại.
              </p>
            )}
            {open === "list" && groups.length > 0 && (
              <p className="pt-1 text-center text-sm text-dim">
                Muốn đi nơi khác? <AnswerLink onClick={() => setOpen("answer")} />
              </p>
            )}
          </div>
        </div>
      </Sheet>
    </>
  );
}

/** "Trả lời" inside the list-only modal: switches to the modal with the input. */
function AnswerLink({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="font-semibold text-ember underline-offset-2 active:underline">
      Trả lời
    </button>
  );
}
