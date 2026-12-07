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
  let v = value.trim();
  if (!v) return null;
  // A link typed without https:// ("instagram.com/abc", "fb.com/abc").
  if (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+\//i.test(v)) v = "https://" + v;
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

/**
 * What tapping a profile icon does: open the page, or (a bare Facebook ID or name,
 * whose page can't be built reliably) copy it so it can be searched in the app.
 */
export function socialAction(kind: Social, value: string): { open: string } | { copy: string } | null {
  const v = value.trim();
  if (!v) return null;
  const url = socialUrl(kind, v);
  const isLink = /^https?:\/\//i.test(v) || /^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+\//i.test(v);
  if (kind === "facebook" && !isLink) return { copy: v.replace(/^@/, "") };
  return url ? { open: url } : null;
}
