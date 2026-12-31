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
    "leader", // TRUE = "Dẫn đoàn" badge, an honour only (no extra rights)
    "moto", // JSON: Bốc Đầu's wallet (bá khí, shop items, Exciter), see lib/moto-shop.ts and lib/db/moto.ts
    "city", // JSON: Ride or Die City ({look}: what they wear, see lib/city/look.ts and lib/db/city.ts)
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
    "formation", // JSON [{rider, pillion?}] from lead (first) to sweep (last); see lib/formation.ts
    "weatherLat", // where the forecast is for, picked by an admin (see lib/weather.ts)
    "weatherLng",
    "weatherPlace", // its name, as shown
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
  Payments: ["id", "tourId", "fromUserId", "toUserId", "amount", "createdBy", "createdAt", "deletedAt"],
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
  // Finished mini games, sent by the game server (game-server/). JSON arrays of user ids.
  GameResults: ["id", "game", "roomCode", "playedAt", "playerIds", "winnerId", "boomIds", "score"],
  MomentComments: ["id", "momentId", "authorId", "content", "createdAt", "deletedAt", "parentId"], // parentId: a reply (one level only)
  // "Đã ghé qua": places the group has been. A place made from a tour (tourId) follows
  // the tour's name, end date and people until an admin edits it (detached = TRUE).
  Places: [
    "id",
    "name",
    "date", // YYYY-MM-DD
    "memberIds", // JSON array of user ids
    "guestNames", // JSON array of plain names (not linked to tour guests)
    "mapUrl",
    "tourId",
    "detached", // TRUE once edited by hand: stop following the tour
    "createdBy",
    "createdAt",
    "updatedAt",
    "deletedAt",
    "albumTourId", // unused (old album sync; replaced by tourId links)
    "lat", // map pin, from mapUrl or picked by an admin (see lib/geo.ts)
    "lng",
  ],
  // Photos uploaded straight into a place's album (the linked tour's moment photos are read live).
  PlacePhotos: [
    "id",
    "placeId",
    "url",
    "publicId",
    "w",
    "h",
    "userId",
    "createdAt",
    "deletedAt",
    "sourceTourId", // unused (old album sync)
  ],
  // SOS from someone on an ongoing tour: kind, where they were, who is coming to help.
  SosAlerts: [
    "id",
    "tourId",
    "userId",
    "kind", // car | crash | lost | fuel
    "lat",
    "lng",
    "accuracy", // metres
    "helpers", // JSON array of user ids who tapped "Tôi đang tới"
    "createdAt",
    "resolvedAt",
    "resolvedBy",
  ],
  // Web Push: one row per device that turned notifications on.
  PushSubscriptions: [
    "id",
    "userId",
    "endpoint", // the push service address given by the browser (Apple/Google/Mozilla)
    "p256dh",
    "auth",
    "device", // short user-agent hint, for humans
    "createdAt",
    "deletedAt", // turned off, or the push service said it is gone
  ],
  // "Cuối tuần này cậu muốn đi đâu?": one row per person per place; kept across weeks.
  Wishes: [
    "id",
    "place", // as typed
    "placeKey", // folded, for matching ("Ba Vì" = "ba vi")
    "userId",
    "createdAt",
    "tourId", // set when an admin made a tour from this wish (then hidden)
    "deletedAt", // the person withdrew
  ],
  // "Xin tham gia": a member (userId) or a visitor (name + phone) asking to join an upcoming tour.
  JoinRequests: [
    "id",
    "tourId",
    "userId", // empty for a visitor who is not logged in
    "name",
    "phone",
    "status", // pending | approved | rejected | cancelled
    "rejectReason",
    "createdAt",
    "reviewedBy",
    "reviewedAt",
  ],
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
  // The group chat ("Nhắn tin" in the bottom nav): plain text only, everyone in it.
  ChatMessages: ["id", "userId", "text", "createdAt", "deletedAt"],
} as const;

export type TableName = keyof typeof SCHEMA;
export type Row<T extends TableName> = Record<(typeof SCHEMA)[T][number], string>;
