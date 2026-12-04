/**
 * Google Sheets schema: each key is a sheet (tab) name, the array is its header row.
 * Column order matters — rows are read/written positionally against these headers.
 * Add new columns only at the END of a list so existing data stays aligned.
 */
export const SCHEMA = {
  Users: [
    "id",
    "phone",
    "passwordHash",
    "name",
    "avatarUrl",
    "avatarPublicId",
    "birthday",
    "tiktok",
    "instagram",
    "facebook",
    "x",
    "role", // admin | member | guest
    "status", // pending | active | rejected | deleted
    "isFirstLogin", // TRUE | FALSE
    "tokenVersion",
    "mergedInto",
    "rejectReason",
    "createdBy",
    "createdAt",
    "updatedAt",
    "approvedBy",
    "approvedAt",
    "joinedSince", // YYYY-MM, optional: month they joined Ride or Die
  ],
  Tours: [
    "id",
    "name",
    "tag",
    "location",
    "description",
    "startDate",
    "endDate",
    "coverUrl",
    "coverPublicId",
    "createdBy",
    "createdAt",
    "updatedAt",
    "deletedAt",
    "closedAt", // set once by an admin; closed tours are final (no member/expense changes)
    "closedBy",
  ],
  TourMembers: ["tourId", "userId", "addedBy", "addedAt"],
  Expenses: [
    "id",
    "tourId",
    "title",
    "amount",
    "paidBy",
    "date",
    "participants", // JSON array of userIds; empty = all tour members
    "receiptUrl",
    "receiptPublicId",
    "status", // pending | approved | rejected
    "rejectReason",
    "createdBy",
    "createdAt",
    "updatedAt",
    "reviewedBy",
    "reviewedAt",
    "deletedAt",
    "settleMode", // unused (on-the-spot option was dropped); kept so the sheet's columns stay aligned
  ],
  Payments: [
    "id",
    "tourId",
    "fromUserId",
    "toUserId",
    "amount",
    "createdBy",
    "createdAt",
    "deletedAt",
  ],
  Moments: [
    "id",
    "tourId",
    "authorId",
    "content",
    "images", // JSON array of {url, publicId, w, h}
    "likeCount",
    "commentCount",
    "createdAt",
    "updatedAt",
    "deletedAt",
  ],
  MomentLikes: ["momentId", "userId", "createdAt"],
  MomentComments: ["id", "momentId", "authorId", "content", "createdAt", "deletedAt"],
  // One row per guest merge, with what it changed so an admin can undo it exactly.
  Merges: [
    "id",
    "guestId",
    "userId",
    "changes", // JSON MergeChanges (see lib/db/merge.ts)
    "createdBy",
    "createdAt",
    "undoneBy",
    "undoneAt",
  ],
} as const;

export type TableName = keyof typeof SCHEMA;
export type Row<T extends TableName> = Record<(typeof SCHEMA)[T][number], string>;
