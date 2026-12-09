"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { postComment, removeComment, updateComment } from "@/app/actions/moment-social";
import Avatar from "@/components/Avatar";
import ConfirmSheet from "@/components/ConfirmSheet";
import { Alert, Button } from "@/components/ui";
import { MAX_COMMENT } from "@/lib/comment-limits";

export type CommentView = {
  id: string;
  parentId: string; // "" for a top-level comment; replies go one level deep only
  author: { id: string; name: string; avatarUrl: string };
  content: string;
  when: string;
  canDelete: boolean;
  editUntil: number; // ms; the author may edit until then (0: never)
};

/** A moment's comments, oldest first; logged-in people write at the bottom. */
export default function MomentComments({
  momentId,
  canComment,
  comments,
}: {
  momentId: string;
  canComment: boolean;
  comments: CommentView[];
}) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<CommentView | null>(null);
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const [replying, setReplying] = useState<{ to: CommentView; text: string } | null>(null);
  // "Sửa" disappears by itself once the 5 minutes are over.
  const [now, setNow] = useState(() => Date.now());
  const nextDeadline = Math.min(...comments.map((c) => c.editUntil).filter((t) => t > now));
  useEffect(() => {
    if (!Number.isFinite(nextDeadline)) return;
    const t = setTimeout(() => setNow(Date.now()), Math.max(0, nextDeadline - Date.now()) + 50);
    return () => clearTimeout(t);
  }, [nextDeadline]);

  const save = () =>
    start(async () => {
      if (!editing) return;
      setError(null);
      const r = await updateComment(editing.id, editing.text);
      if ("error" in r) return setError(r.error);
      setEditing(null);
      router.refresh();
    });
  const [pending, start] = useTransition();

  const send = () =>
    start(async () => {
      setError(null);
      const r = await postComment(momentId, text);
      if ("error" in r) return setError(r.error);
      setText("");
      router.refresh();
    });

  const sendReply = () =>
    start(async () => {
      if (!replying) return;
      setError(null);
      const r = await postComment(momentId, replying.text, replying.to.id);
      if ("error" in r) return setError(r.error);
      setReplying(null);
      router.refresh();
    });

  const tops = comments.filter((c) => !c.parentId);
  const repliesOf = (id: string) => comments.filter((c) => c.parentId === id);

  // one comment bubble with its meta row; `reply` = a reply (smaller). Replying to a reply
  // goes under the same top-level comment.
  const item = (c: CommentView, reply: boolean) => (
    <div key={c.id} className="flex gap-2.5">
      {/* member pages need a login */}
      {canComment ? (
        <Link href={`/members/${c.author.id}`} className="shrink-0">
          <Avatar url={c.author.avatarUrl} size={reply ? 26 : 34} />
        </Link>
      ) : (
        <span className="shrink-0">
          <Avatar url={c.author.avatarUrl} size={reply ? 26 : 34} />
        </span>
      )}
      <div className="min-w-0 flex-1">
        {editing?.id === c.id ? (
          <div className="space-y-2">
            <textarea
              value={editing.text}
              onChange={(e) => setEditing({ id: c.id, text: e.target.value })}
              maxLength={MAX_COMMENT}
              rows={2}
              autoFocus
              className="block w-full resize-none rounded-2xl border border-ember bg-surface px-3 py-2 outline-none ring-2 ring-ember/25"
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" disabled={pending} onClick={() => setEditing(null)} className="!px-4 !py-1.5 text-sm">
                Huỷ
              </Button>
              <Button disabled={pending || !editing.text.trim()} onClick={save} className="!px-4 !py-1.5 text-sm">
                {pending ? "Đang lưu…" : "Lưu"}
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="inline-block max-w-full rounded-2xl bg-surface px-3 py-2 ring-1 ring-line">
              <p className="text-sm font-semibold">{c.author.name}</p>
              <p className={`whitespace-pre-line break-words text-ink/90 ${reply ? "text-sm" : ""}`}>{c.content}</p>
            </div>
            <p className="mt-0.5 flex gap-5 px-3 text-xs text-dim">
              <span>{c.when}</span>
              {canComment && (
                <button type="button" onClick={() => setReplying({ to: c, text: "" })} className="font-semibold active:text-ink">
                  Trả lời
                </button>
              )}
              {c.editUntil > now && (
                <button type="button" onClick={() => setEditing({ id: c.id, text: c.content })} className="font-semibold active:text-ink">
                  Sửa
                </button>
              )}
              {c.canDelete && (
                <button type="button" onClick={() => setRemoving(c)} className="font-semibold active:text-danger">
                  Xoá
                </button>
              )}
            </p>
          </>
        )}
      </div>
    </div>
  );

  return (
    <section id="binh-luan" className="scroll-mt-20 space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-gold">💬 Bình luận ({comments.length})</p>
      {comments.length === 0 ? (
        <p className="text-sm text-dim">Chưa có bình luận nào{canComment ? ", hãy là người đầu tiên." : "."}</p>
      ) : (
        <ul className="space-y-3">
          {tops.map((c) => {
            const replies = repliesOf(c.id);
            const open = !!replying && (replying.to.id === c.id || replying.to.parentId === c.id);
            return (
              <li key={c.id} className="space-y-2">
                {item(c, false)}
                {(replies.length > 0 || open) && (
                  <div className="ml-11 space-y-2">
                    {replies.map((r) => item(r, true))}
                    {open && (
                      <div className="space-y-2">
                        <textarea
                          value={replying.text}
                          onChange={(e) => setReplying({ to: replying.to, text: e.target.value })}
                          maxLength={MAX_COMMENT}
                          rows={2}
                          autoFocus
                          placeholder={`Trả lời ${replying.to.author.name}…`}
                          className="block w-full resize-none rounded-2xl border border-ember bg-surface px-3 py-2 text-sm outline-none ring-2 ring-ember/25"
                        />
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="secondary"
                            disabled={pending}
                            onClick={() => setReplying(null)}
                            className="!px-4 !py-1.5 text-sm"
                          >
                            Huỷ
                          </Button>
                          <Button disabled={pending || !replying.text.trim()} onClick={sendReply} className="!px-4 !py-1.5 text-sm">
                            {pending ? "Đang gửi…" : "Trả lời"}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {canComment ? (
        <div className="space-y-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={MAX_COMMENT}
            rows={2}
            placeholder="Viết bình luận…"
            className="block w-full resize-none rounded-2xl border border-line bg-surface px-3.5 py-2.5 outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
          />
          <div className="flex items-center gap-2">
            <span className="flex-1 text-xs text-dim">{text.length > MAX_COMMENT - 100 && `${text.length}/${MAX_COMMENT}`}</span>
            <Button disabled={pending || !text.trim()} onClick={send} className="!px-5 !py-2">
              {pending ? "Đang gửi…" : "Gửi"}
            </Button>
          </div>
          {error && <Alert>{error}</Alert>}
        </div>
      ) : (
        <p className="rounded-xl bg-raised px-3 py-2.5 text-sm text-dim ring-1 ring-line">
          <Link href={`/login?next=/moments/${momentId}`} className="font-semibold text-ember">
            Đăng nhập
          </Link>{" "}
          để yêu thích và bình luận.
        </p>
      )}

      <ConfirmSheet
        open={!!removing}
        title="Xoá bình luận?"
        message={
          removing
            ? `“${removing.content.slice(0, 80)}${removing.content.length > 80 ? "…" : ""}”` +
              (repliesOf(removing.id).length ? ` — các trả lời của bình luận này cũng sẽ ẩn theo.` : "")
            : ""
        }
        confirmLabel="Xoá"
        danger
        pending={pending}
        onCancel={() => setRemoving(null)}
        onConfirm={() =>
          start(async () => {
            const r = await removeComment(removing!.id);
            setRemoving(null);
            if ("error" in r) return setError(r.error);
            router.refresh();
          })
        }
      />
    </section>
  );
}
