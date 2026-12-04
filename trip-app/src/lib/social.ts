const BASE = {
  tiktok: "https://www.tiktok.com/@",
  instagram: "https://www.instagram.com/",
  facebook: "https://www.facebook.com/",
  x: "https://x.com/",
} as const;

export type Social = keyof typeof BASE;
export const SOCIAL_LABELS: Record<Social, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  facebook: "Facebook",
  x: "X",
};

/** Accept a full link or a bare/@username and return a safe https URL. */
export function socialUrl(kind: Social, value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) {
    try {
      const u = new URL(v);
      return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
    } catch {
      return null;
    }
  }
  const handle = v.replace(/^@/, "").replace(/[^\w.\-]/g, "");
  return handle ? BASE[kind] + handle : null;
}
