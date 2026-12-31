"use client";

import { useEffect, useRef, useState } from "react";
import Avatar from "@/components/Avatar";
import { chatMessages, deleteChat, sendChat } from "@/app/actions/chat";
import { CHAT_MAX, CHAT_SEEN_KEY, type ChatView } from "@/lib/chat";

/** How often (ms) the chat asks for what's new while it's open and on screen. */
const POLL_MS = 4000;

const vnDay = (iso: string) =>
  new Date(iso).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", weekday: "long", day: "2-digit", month: "2-digit" });
const vnTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit" });

/** The group chat: the latest messages (mine on the right), a box to write in above the bottom nav. Text only. */
export default function ChatRoom({ initial, me }: { initial: ChatView[]; me: { id: string; admin: boolean; active: boolean } }) {
  const [msgs, setMsgs] = useState(initial);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const end = useRef<HTMLDivElement | null>(null);
  const first = useRef(true);

  // what's new, every few seconds while the page is on screen
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      chatMessages()
        .then((m) => setMsgs((was) => (was.length === m.length && was.at(-1)?.id === m.at(-1)?.id ? was : m)))
        .catch(() => {});
    }, POLL_MS);
    return () => clearInterval(t);
  }, []);

  // down to the newest (at once the first time, smoothly after, only if I was near the bottom anyway); seen up to it
  useEffect(() => {
    const near = innerHeight + scrollY > document.body.scrollHeight - 240;
    if (first.current || near) end.current?.scrollIntoView({ block: "end", behavior: first.current ? "auto" : "smooth" });
    first.current = false;
    const last = msgs.at(-1);
    if (last) {
      try {
        localStorage.setItem(CHAT_SEEN_KEY, last.createdAt);
      } catch {}
      dispatchEvent(new Event("rod-chat-seen"));
    }
  }, [msgs]);

  const send = async () => {
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true);
    setError("");
    const r = await sendChat(t).catch(() => ({ error: "Mất kết nối, thử lại nhé" }));
    setBusy(false);
    if ("error" in r) return setError(r.error);
    setText("");
    setMsgs(r.messages);
    first.current = true; // (my own: down to it, whatever)
  };
  const remove = async (id: string) => {
    setPicked(null);
    const r = await deleteChat(id).catch(() => ({ error: "Mất kết nối, thử lại nhé" }));
    if ("error" in r) return setError(r.error);
    setMsgs(r.messages);
  };

  return (
    <>
      <div className="space-y-1 px-3 pb-32 pt-3">
        {msgs.length === 0 && <p className="py-16 text-center text-sm text-dim">Chưa có tin nhắn nào. Nói gì đó với cả nhóm đi!</p>}
        {msgs.map((m, i) => {
          const prev = msgs[i - 1];
          const newDay = !prev || vnDay(prev.createdAt) !== vnDay(m.createdAt);
          // (the same person again within a few minutes: no name and picture again)
          const run = !newDay && prev?.userId === m.userId && Date.parse(m.createdAt) - Date.parse(prev.createdAt) < 5 * 60_000;
          const mine = m.userId === me.id;
          const canDelete = mine || me.admin;
          return (
            <div key={m.id}>
              {newDay && <p className="py-2 text-center text-xs font-semibold text-dim">{vnDay(m.createdAt)}</p>}
              <div className={`flex items-end gap-2 ${mine ? "justify-end" : ""} ${run ? "" : "pt-2"}`}>
                {!mine && <div className="w-8 shrink-0">{!run && <Avatar url={m.avatarUrl} size={32} />}</div>}
                <div className={`flex max-w-[78%] flex-col ${mine ? "items-end" : "items-start"}`}>
                  {!mine && !run && <span className="px-1 pb-0.5 text-xs font-semibold text-gold">{m.name}</span>}
                  <button
                    type="button"
                    onClick={() => canDelete && setPicked(picked === m.id ? null : m.id)}
                    className={`whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-left text-[15px] leading-snug ${
                      mine ? "rounded-br-md bg-ember text-white" : "rounded-bl-md bg-raised ring-1 ring-line"
                    }`}
                  >
                    {m.text}
                  </button>
                  <span className="px-1 pt-0.5 text-[10px] text-dim">
                    {vnTime(m.createdAt)}
                    {picked === m.id && (
                      <button type="button" onClick={() => remove(m.id)} className="ml-2 font-semibold text-danger">
                        Xoá tin
                      </button>
                    )}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>

      {/* the box to write in, just above the bottom nav */}
      <div className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 border-t border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto max-w-md px-3 py-2">
          {error && <p className="pb-1 text-xs text-danger">{error}</p>}
          {me.active ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
              className="flex items-end gap-2"
            >
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value.slice(0, CHAT_MAX))}
                onKeyDown={(e) => {
                  // (a computer's Enter sends; Shift+Enter a new line; a phone's Enter is a new line)
                  if (e.key === "Enter" && !e.shiftKey && !matchMedia("(pointer: coarse)").matches) {
                    e.preventDefault();
                    send();
                  }
                }}
                rows={Math.min(4, Math.max(1, text.split("\n").length))}
                maxLength={CHAT_MAX}
                placeholder="Nhắn cho cả nhóm…"
                className="min-w-0 flex-1 resize-none rounded-2xl border border-line bg-bg px-3.5 py-2.5 text-[15px] outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
              />
              <button
                type="submit"
                disabled={busy || !text.trim()}
                className="h-11 shrink-0 rounded-2xl bg-ember px-4 font-semibold text-white disabled:opacity-50"
              >
                {busy ? "…" : "Gửi"}
              </button>
            </form>
          ) : (
            <p className="py-2 text-center text-sm text-dim">Tài khoản đang chờ duyệt: chưa gửi tin được.</p>
          )}
        </div>
      </div>
    </>
  );
}
