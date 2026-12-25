// The town's daily quests: each once a day, paying bá khí (the list is DAILIES, with the system quests). Some the
// server checks itself (a meal bought, a coffee, an order taken, a lap raced, a ticket up high, a ride on one's own
// bike); the rest the game reports when it sees them done, each still only once a day. Pure: shared by the phone and
// the server.

import { DAILIES, type Daily } from "./achievements";

export type QuestId =
  | "eat"
  | "coffee"
  | "sea"
  | "fair"
  | "visit"
  | "chat"
  | "race"
  | "order"
  | "tent"
  | "lift"
  | "tower"
  | "balloon"
  | "ride"
  | "photo"
  | "sing";
export type Quest = Daily & { id: QuestId };
export const QUESTS = DAILIES as Quest[];
export const questOf = (id: string) => QUESTS.find((q) => q.id === id) ?? null;
/** The ones the game reports (it sees them done); the rest the server sees for itself. */
export const REPORTED: QuestId[] = ["sea", "fair", "visit", "chat", "tent", "lift", "photo", "sing"];
/** A ride on one's own bike counts for the day once it's this far (km). */
export const RIDE_QUEST_KM = 2;
