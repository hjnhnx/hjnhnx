import "server-only";
import { nanoid } from "nanoid";
import { appendRow, clearRows, readTable, updateRow, type Stored } from "./sheets";

export type MomentCommentRow = Stored<"MomentComments">;

/** Moments this user has hearted. */
export async function likedBy(userId: string) {
  return new Set((await readTable("MomentLikes")).filter((l) => l.userId === userId).map((l) => l.momentId));
}

/** Heart or un-heart; returns whether the moment is now hearted by the user. */
export async function toggleLike(momentId: string, userId: string) {
  const mine = (await readTable("MomentLikes")).filter((l) => l.momentId === momentId && l.userId === userId);
  if (mine.length) {
    await clearRows("MomentLikes", mine); // all of them: a double tap may have added two
    return false;
  }
  await appendRow("MomentLikes", { momentId, userId, createdAt: new Date().toISOString() });
  return true;
}

/** Comments that show: not deleted, and replies only while their parent is still there. */
async function liveComments() {
  const rows = (await readTable("MomentComments")).filter((c) => c.id && !c.deletedAt);
  const ids = new Set(rows.map((c) => c.id));
  return rows.filter((c) => !c.parentId || ids.has(c.parentId));
}

/** Live comments of one moment, oldest first (reads like a conversation); replies carry parentId. */
export async function listComments(momentId: string) {
  return (await liveComments()).filter((c) => c.momentId === momentId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** Live comments (replies included) grouped by moment, oldest first. */
export async function commentsByMoment() {
  const by = new Map<string, MomentCommentRow[]>();
  for (const c of (await liveComments()).sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    const list = by.get(c.momentId);
    if (list) list.push(c);
    else by.set(c.momentId, [c]);
  }
  return by;
}

export async function findComment(id: string) {
  return (await readTable("MomentComments")).find((c) => c.id === id && !c.deletedAt) ?? null;
}

export async function addComment(momentId: string, authorId: string, content: string, parentId = "") {
  const row = { id: nanoid(10), momentId, authorId, content, parentId, createdAt: new Date().toISOString() };
  await appendRow("MomentComments", row);
  return row;
}

export async function editComment(c: MomentCommentRow, content: string) {
  return updateRow("MomentComments", c, { content });
}

export async function deleteComment(c: MomentCommentRow) {
  return updateRow("MomentComments", c, { deletedAt: new Date().toISOString() });
}
