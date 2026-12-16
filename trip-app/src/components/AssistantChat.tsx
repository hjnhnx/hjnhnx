"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { askAssistant } from "@/app/actions/assistant";
import Sheet from "@/components/Sheet";
import type { ChatMessage } from "@/lib/assistant";

const KEEP = "assistant-chat"; // the conversation, for this visit (tab)
const ZALO_GROUP = "https://zalo.me/g/mufhgq507"; // the group's Zalo, when the questions run out for today
const ASK_MAX = 300;
const HIDDEN = ["/game", "/login", "/register", "/onboarding"]; // (games: the button would be in the way)
const SUGGEST = ["Tôi còn nợ ai bao nhiêu?", "Bốc Đầu chơi thế nào?", "Thêm khoản chi ở đâu?", "Kể chuyện vui về đi phượt đi"];

/** "Trợ lý Ride or Die": a chat bubble over the pages (not the games), the conversation in a sheet. */
export default function AssistantChat() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [limit, setLimit] = useState(false); // no more questions today: off to the Zalo group
  const end = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEEP) || "[]") as ChatMessage[];
      if (Array.isArray(saved) && saved.length) setTimeout(() => setMsgs(saved), 0);
    } catch {
      /* nothing kept */
    }
  }, []);
  useEffect(() => {
    sessionStorage.setItem(KEEP, JSON.stringify(msgs.slice(-30)));
    end.current?.scrollIntoView({ block: "end" });
  }, [msgs, open, busy]);

  if (HIDDEN.some((p) => path === p || path.startsWith(`${p}/`))) return null;

  const send = async (q: string) => {
    const question = q.trim().slice(0, ASK_MAX);
    if (!question || busy) return;
    const next: ChatMessage[] = [...msgs, { role: "user", content: question }];
    setMsgs(next);
    setText("");
    setError("");
    setBusy(true);
    const r = await askAssistant(next).catch(() => ({ error: "Mất kết nối, thử lại nhé" }));
    if ("error" in r && "limit" in r && r.limit) setLimit(true);
    else if ("error" in r) setError(r.error);
    else setMsgs([...next, { role: "assistant", content: r.answer }]);
    setBusy(false);
  };

  return (
    <>
      <button
        type="button"
        aria-label="Hỏi Trợ lý Ride or Die"
        onClick={() => setOpen(true)}
        className="fixed z-30 flex h-12 w-12 items-center justify-center rounded-full bg-ember text-2xl text-white shadow-lg shadow-ember/30 ring-2 ring-white/10 active:scale-95"
        style={{ bottom: "calc(5.25rem - 10px + env(safe-area-inset-bottom))", right: "max(0.75rem, calc((100vw - 28rem) / 2 + 0.75rem))" }}
      >
        🤖
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="🏍️ Trợ lý Ride or Die">
        <div className="flex h-[60dvh] flex-col gap-2">
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
            <Bubble mine={false}>
              Chào bạn! Mình là trợ lý của Ride or Die 🤘 Hỏi mình cách dùng app, luật game, hay tour và tiền nong của bạn nhé.
            </Bubble>
            {msgs.map((m, i) => (
              <Bubble key={i} mine={m.role === "user"}>
                {m.role === "user" ? m.content : rich(m.content)}
              </Bubble>
            ))}
            {busy && <Bubble mine={false}>Đang nghĩ… 🏍️💨</Bubble>}
            {error && <p className="text-center text-sm text-danger">{error}</p>}
            {limit && (
              <Bubble mine={false}>
                Hôm nay bạn hỏi hết lượt rồi 😅 Vào nhóm Zalo Ride or Die hỏi thẳng anh em, vừa nhanh vừa vui, lại được rủ đi tour nữa! 🏍️
                <a
                  href={ZALO_GROUP}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 block rounded-xl bg-sky-600 px-3 py-2 text-center font-semibold text-white"
                >
                  💬 Tham gia nhóm Zalo
                </a>
              </Bubble>
            )}
            {msgs.length === 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {SUGGEST.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="rounded-full px-3 py-1.5 text-xs font-semibold text-ember ring-1 ring-ember/40 active:bg-ember/10"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            <div ref={end} />
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              send(text);
            }}
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={ASK_MAX}
              placeholder="Hỏi gì đi bạn…"
              aria-label="Câu hỏi"
              className="min-w-0 flex-1 rounded-xl border border-line bg-surface px-3.5 py-2.5 outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
            />
            <button
              type="submit"
              disabled={busy || limit || !text.trim()}
              className="rounded-xl bg-ember px-4 font-semibold text-white disabled:opacity-50"
            >
              Gửi
            </button>
          </form>
          <p className="text-center text-[11px] text-dim">
            Trợ lý AI (Cloudflare) có thể trả lời sai: số tiền chính xác xem ở tab Tổng kết.
          </p>
        </div>
      </Sheet>
    </>
  );
}

/** The bot's bit of markdown, shown: **bold**, and "* " / "- " lines as bullets. */
function rich(text: string) {
  return text.split("\n").map((line, i, all) => {
    const bullet = /^\s*[*-]\s+/.test(line);
    const body = line.replace(/^\s*[*-]\s+/, "");
    const parts = body.split(/\*\*(.+?)\*\*/g).map((p, k) => (k % 2 ? <b key={k}>{p}</b> : p.replace(/\*\*/g, "")));
    return (
      <span key={i}>
        {bullet && "• "}
        {parts}
        {i < all.length - 1 && "\n"}
      </span>
    );
  });
}

function Bubble({ mine, children }: { mine: boolean; children: React.ReactNode }) {
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <p
        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm ${
          mine ? "rounded-br-md bg-ember text-white" : "rounded-bl-md bg-raised text-ink ring-1 ring-line"
        }`}
      >
        {children}
      </p>
    </div>
  );
}
