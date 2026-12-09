"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { addComment, deleteComment, editComment, findComment, listComments, toggleLike } from "@/lib/db/moment-social";
import { findMomentById } from "@/lib/db/moments";
import { COMMENT_EDIT_MS, MAX_COMMENT } from "@/lib/comment-limits";
import { notify } from "@/lib/push";

/** Heart / un-heart a moment (logged-in members). */
export async function toggleMomentLike(momentId: string): Promise<{ error: string } | { liked: boolean }> {
  const user = await requireUser();
  const m = await findMomentById(String(momentId));
  if (!m) return { error: "Khoảnh khắc không còn" };
  return { liked: await toggleLike(m.id, user.id) };
}

/** Comment on a moment, or reply to a comment (kept one level deep). The moment's author
 *  and, for a reply, the comment's author are told (never about their own words). */
export async function postComment(momentId: string, text: string, replyTo?: string): Promise<{ error: string } | { ok: true }> {
  const user = await requireUser();
  const content = String(text ?? "").trim();
  if (!content) return { error: "Bạn chưa viết gì" };
  if (content.length > MAX_COMMENT) return { error: `Bình luận tối đa ${MAX_COMMENT} ký tự` };
  const m = await findMomentById(String(momentId));
  if (!m) return { error: "Khoảnh khắc không còn" };
  // Replying to a reply files it under the same top-level comment (one level only);
  // the person replied to is the one told.
  let to = null;
  let thread = null;
  if (replyTo) {
    to = await findComment(String(replyTo));
    thread = to?.parentId ? await findComment(to.parentId) : to;
    if (!to || !thread || thread.momentId !== m.id) return { error: "Bình luận này không còn" };
  }
  const earlier = await listComments(m.id);
  await addComment(m.id, user.id, content, thread?.id ?? "");
  const body = content.length > 120 ? content.slice(0, 117) + "…" : content;
  const url = `/moments/${m.id}`;
  if (to && to.authorId !== user.id) {
    notify([to.authorId], { title: `↩️ ${user.name} trả lời bình luận của bạn`, body, url, tag: `comment-reply-${thread!.id}` });
  }
  if (m.authorId !== user.id && m.authorId !== to?.authorId) {
    notify([m.authorId], { title: `💬 ${user.name} bình luận khoảnh khắc của bạn`, body, url, tag: `moment-comment-${m.id}` });
  }
  // Everyone else who commented here follows the conversation.
  const told = new Set([user.id, m.authorId, to?.authorId ?? ""]);
  const followers = [...new Set(earlier.map((c) => c.authorId))].filter((id) => !told.has(id));
  if (followers.length) {
    notify(followers, {
      title: "💬 Bài viết bạn quan tâm có bình luận mới",
      body: `${user.name}: ${body}`,
      url,
      tag: `moment-follow-${m.id}`,
    });
  }
  revalidatePath(url);
  return { ok: true };
}

/** Fix your own comment, within a few minutes of posting it. */
export async function updateComment(id: string, text: string): Promise<{ error: string } | { ok: true }> {
  const user = await requireUser();
  const content = String(text ?? "").trim();
  if (!content) return { error: "Bình luận không được để trống" };
  if (content.length > MAX_COMMENT) return { error: `Bình luận tối đa ${MAX_COMMENT} ký tự` };
  const c = await findComment(String(id));
  if (!c) return { error: "Bình luận không còn" };
  if (c.authorId !== user.id) return { error: "Bạn chỉ sửa được bình luận của mình" };
  // a little grace for the time the request takes
  if (Date.now() - Date.parse(c.createdAt) > COMMENT_EDIT_MS + 30_000) return { error: "Đã quá 5 phút, không sửa được nữa" };
  await editComment(c, content);
  revalidatePath(`/moments/${c.momentId}`);
  return { ok: true };
}

/** Remove a comment: only its author. */
export async function removeComment(id: string): Promise<{ error: string } | { ok: true }> {
  const user = await requireUser();
  const c = await findComment(String(id));
  if (!c) return { error: "Bình luận không còn" };
  if (c.authorId !== user.id) return { error: "Bạn chỉ xoá được bình luận của mình" };
  await deleteComment(c); // its replies stop showing with it
  revalidatePath(`/moments/${c.momentId}`);
  return { ok: true };
}
