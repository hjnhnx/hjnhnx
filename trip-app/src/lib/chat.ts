/** The group chat's rules, shared by the page and the server. */
export const CHAT_MAX = 500;
/** How many of the latest messages the chat shows. */
export const CHAT_SHOWN = 150;
/** One message per this many ms per person (no flooding everyone's phone). */
export const CHAT_GAP_MS = 2000;
/** Where the last message I've seen is kept on this phone (for the dot on the nav button). */
export const CHAT_SEEN_KEY = "rod-chat-seen";

export type ChatView = { id: string; userId: string; name: string; avatarUrl: string; text: string; createdAt: string };
