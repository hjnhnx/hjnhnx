"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { addComment, deleteComment, editComment, findComment, toggleLike } from "@/lib/db/moment-social";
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

/** Comment on a moment, or reply to a top-level comment (one level only). The moment's author
 *  and, for a reply, the comment's author are told (never about their own words). */
export async function postComment(momentId: string, text: string, replyTo?: string): Promise<{ error: string } | { ok: true }> {
  const user = await requireUser();
  const content = String(text ?? "").trim();
  if (!content) return { error: "Bạn chưa viết gì" };
  if (content.length > MAX_COMMENT) return { error: `Bình luận tối đa ${MAX_COMMENT} ký tự` };
  const m = await findMomentById(String(momentId));
  if (!m) return { error: "Khoảnh khắc không còn" };
  let parent = null;
  if (replyTo) {
    parent = await findComment(String(replyTo));
    if (!parent || parent.momentId !== m.id) return { error: "Bình luận này không còn" };
    if (parent.parentId) return { error: "Chỉ trả lời được bình luận gốc" };
  }
  await addComment(m.id, user.id, content, parent?.id ?? "");
  const body = content.length > 120 ? content.slice(0, 117) + "…" : content;
  const url = `/moments/${m.id}`;
  if (parent && parent.authorId !== user.id) {
    notify([parent.authorId], { title: `↩️ ${user.name} trả lời bình luận của bạn`, body, url, tag: `comment-reply-${parent.id}` });
  }
  if (m.authorId !== user.id && m.authorId !== parent?.authorId) {
    notify([m.authorId], { title: `💬 ${user.name} bình luận khoảnh khắc của bạn`, body, url, tag: `moment-comment-${m.id}` });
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

/** Remove a comment: its author or an admin. */
export async function removeComment(id: string): Promise<{ error: string } | { ok: true }> {
  const user = await requireUser();
  const c = await findComment(String(id));
  if (!c) return { error: "Bình luận không còn" };
  if (c.authorId !== user.id && user.role !== "admin") return { error: "Bạn không xoá được bình luận này" };
  await deleteComment(c); // its replies stop showing with it
  revalidatePath(`/moments/${c.momentId}`);
  return { ok: true };
}
