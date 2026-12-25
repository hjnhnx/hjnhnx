// What a player in Ride or Die City wears: picked on the first visit (a man or a woman, the colours), kept in the
// account (Users.city, JSON). Pure: shared by the page, the game and the server's check.

export type Gender = "m" | "f";
/** The faces one can wear (drawn in a few strokes on the head's front). */
export const FACES = [
  { id: "plain", name: "Bình thường", emoji: "😐" },
  { id: "smile", name: "Cười", emoji: "😄" },
  { id: "cool", name: "Ngầu", emoji: "😎" },
  { id: "sleepy", name: "Buồn ngủ", emoji: "😴" },
  { id: "angry", name: "Tức giận", emoji: "😡" },
  { id: "crazy", name: "Lầy", emoji: "🤪" },
  { id: "smirk", name: "Đểu", emoji: "😏" },
  { id: "cry", name: "Khóc", emoji: "😭" },
] as const;
export type FaceId = (typeof FACES)[number]["id"];
const FACE_IDS = FACES.map((f) => f.id);
export type CityLook = {
  g: Gender;
  /** the top: long-sleeved, or (a woman's) a crop top */
  top: "long" | "crop";
  /** below: trousers, or (a woman's) a long skirt or a short one */
  bottom: "trousers" | "skirt" | "miniskirt";
  /** a man's hair is short, or he's bald; a woman's long or in two braids */
  hairdo: "short" | "bald" | "long" | "braids";
  shirt: string;
  pants: string;
  hair: string;
  skin: string;
  /** the face (none picked yet: plain) */
  face?: FaceId;
  /** (in town only, never kept with the look: the title worn over the name) */
  title?: string;
};

/** A change of clothes, after the first pick (free): bá khí. */
export const LOOK_COST = 5;

export const SHIRTS = ["#f26a21", "#dc2626", "#facc15", "#22c55e", "#0ea5e9", "#2563eb", "#7c3aed", "#ec4899", "#f8fafc", "#111827"];
export const PANTS = ["#1f2937", "#111827", "#1e3a8a", "#475569", "#78350f", "#f5f5f4", "#be123c", "#166534", "#f9a8d4", "#a16207"];
export const HAIRS = ["#1f1a17", "#3b2417", "#6b4226", "#a16207", "#e5c07b", "#9ca3af", "#b91c1c", "#7c3aed"];
export const SKINS = ["#f5d6bc", "#e8b48a", "#c68b62", "#8d5a3b"];

/** A first look to start from, for each. */
export const START_LOOK: Record<Gender, CityLook> = {
  m: { g: "m", top: "long", bottom: "trousers", hairdo: "short", shirt: "#2563eb", pants: "#1f2937", hair: "#1f1a17", skin: "#e8b48a" },
  f: { g: "f", top: "crop", bottom: "miniskirt", hairdo: "braids", shirt: "#f26a21", pants: "#1f2937", hair: "#3b2417", skin: "#e8b48a" },
};

const one = <T extends string>(v: unknown, list: readonly T[]): T | null => (list.includes(v as T) ? (v as T) : null);

/** A look as stored (or sent), checked: anything off the lists (or a man in a skirt, …) gives null. */
export function parseLook(raw: unknown): CityLook | null {
  const v = (typeof raw === "string" ? safeJson(raw) : raw) as Record<string, unknown> | null;
  if (!v || typeof v !== "object") return null;
  const g = one(v.g, ["m", "f"] as const);
  const top = one(v.top, ["long", "crop"] as const);
  const bottom = one(v.bottom, ["trousers", "skirt", "miniskirt"] as const);
  const hairdo = one(v.hairdo, ["short", "bald", "long", "braids"] as const);
  const shirt = one(v.shirt, SHIRTS);
  const pants = one(v.pants, PANTS);
  const hair = one(v.hair, HAIRS);
  const skin = one(v.skin, SKINS);
  if (!g || !top || !bottom || !hairdo || !shirt || !pants || !hair || !skin) return null;
  // (a man: long sleeves, trousers, short hair or none; a woman: long or braided hair)
  if (g === "m" && (top !== "long" || bottom !== "trousers" || (hairdo !== "short" && hairdo !== "bald"))) return null;
  if (g === "f" && (hairdo === "short" || hairdo === "bald")) return null;
  // (the face: one of the list, else none (plain))
  const face = one(v.face, FACE_IDS);
  return { g, top, bottom, hairdo, shirt, pants, hair, skin, ...(face ? { face } : {}) };
}

function safeJson(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}
