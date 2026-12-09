import "server-only";

/**
 * Coordinates for places and tours, without any API key:
 * - a Google Maps link: followed (Google hosts only) and read for coordinates, a Plus Code
 *   ("FJ4V H9W Tam Đảo") or, last, the place name it carries;
 * - a name: looked up on OpenStreetMap (Nominatim). Names alone guess wrong too often to be
 *   used without a person checking, so the UI offers them as choices (searchSpots).
 */

export type Spot = { lat: number; lng: number; label: string };
export type Located = Spot & { source: "link" | "code" | "name" };

const round = (n: number) => Number(n.toFixed(5));
const valid = (lat: number, lng: number) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

// ── Nominatim ───────────────────────────────────────────────────────────────

let lastCall = 0;
/** Nominatim's rule: at most one request a second, with an identifying User-Agent. */
async function nominatim(q: string, limit: number) {
  const wait = lastCall + 1100 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=${limit}&countrycodes=vn&accept-language=vi&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, {
    headers: { "User-Agent": "RideOrDie-trip-app/1.0" },
    next: { revalidate: 86_400 },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return [];
  return ((await res.json()) as { lat: string; lon: string; display_name: string }[]).map((r) => ({
    lat: round(Number(r.lat)),
    lng: round(Number(r.lon)),
    label: r.display_name.split(",").slice(0, 3).join(",").trim(),
  }));
}

/** Up to 5 places in Việt Nam matching the text, for a person to pick from. */
export async function searchSpots(q: string): Promise<Spot[]> {
  const query = q.trim().slice(0, 120);
  return query ? nominatim(query, 5).catch(() => []) : [];
}

/**
 * Best single match for an address like "Vườn Quốc gia Ba Vì, Ba Vì, Hà Nội": the whole text,
 * then without its first part, and so on while at least `minParts` parts are left.
 */
async function lookupName(text: string, minParts = 2): Promise<Spot | null> {
  const parts = text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const floor = Math.min(minParts, parts.length);
  for (let i = 0; parts.length - i >= floor && i < 3; i++) {
    const [hit] = await nominatim(parts.slice(i).join(", "), 1).catch(() => []);
    if (hit) return hit;
  }
  return null;
}

// ── Plus Codes (Open Location Code) ─────────────────────────────────────────

const OLC = "23456789CFGHJMPQRVWX";
const PLUS_RE = /^([23456789CFGHJMPQRVWX]{2,8})[+ ]([23456789CFGHJMPQRVWX]{2,3})\b[,\s]*(.*)$/i;

/** First `len` digits of the full code for a point. */
function encodePrefix(lat: number, lng: number, len: number) {
  let la = Math.min(Math.max(lat, -90), 89.999999) + 90;
  let ln = (((lng + 180) % 360) + 360) % 360;
  let res = 20;
  let out = "";
  while (out.length < len) {
    out += OLC[Math.floor(la / res)] + OLC[Math.floor(ln / res)];
    la %= res;
    ln %= res;
    res /= 20;
  }
  return out.slice(0, len);
}

/** Centre of a full code (8 digits, "+", 2 more), to about 14 m. */
function decodeFull(code: string) {
  const digits = code.replace("+", "").toUpperCase().slice(0, 10);
  let lat = -90;
  let lng = -180;
  let res = 20;
  for (let i = 0; i + 1 < digits.length; i += 2) {
    lat += OLC.indexOf(digits[i]) * res;
    lng += OLC.indexOf(digits[i + 1]) * res;
    if (i + 2 < digits.length) res /= 20;
  }
  return { lat: lat + res / 2, lng: lng + res / 2 };
}

/** A short code ("FJ4V+H9W") is relative to a nearby point: recover the full one (OLC spec). */
function recoverNearest(short: string, refLat: number, refLng: number) {
  const pad = 8 - short.indexOf("+");
  const res = Math.pow(20, 2 - pad / 2);
  const c = decodeFull(encodePrefix(refLat, refLng, pad) + short);
  if (refLat + res / 2 < c.lat && c.lat - res >= -90) c.lat -= res;
  else if (refLat - res / 2 > c.lat && c.lat + res <= 90) c.lat += res;
  if (refLng + res / 2 < c.lng) c.lng -= res;
  else if (refLng - res / 2 > c.lng) c.lng += res;
  return c;
}

/** "FJ4V H9W Tam Đảo, Phú Thọ" or "7PJ8FJ4V+H9W": the point, using the place after the code as reference. */
async function fromPlusCode(text: string): Promise<Located | null> {
  const m = text.trim().match(PLUS_RE);
  if (!m) return null;
  const [, head, tail, rest] = m;
  const code = `${head}+${tail}`.toUpperCase();
  const label = rest.split(",").slice(0, 2).join(",").trim() || code;
  if (head.length === 8) {
    const p = decodeFull(code);
    return { lat: round(p.lat), lng: round(p.lng), label, source: "code" };
  }
  if (head.length !== 4 || !rest) return null;
  // The reference only needs to be within ~50 km: the province is enough.
  const ref = await lookupName(rest, 1);
  if (!ref) return null;
  const p = recoverNearest(code, ref.lat, ref.lng);
  return valid(p.lat, p.lng) ? { lat: round(p.lat), lng: round(p.lng), label, source: "code" } : null;
}

// ── Google Maps links ───────────────────────────────────────────────────────

const GOOGLE_HOST = /(^|\.)google\.(com|com\.vn)$|^maps\.app\.goo\.gl$|^goo\.gl$|^g\.co$/;

/** Follow a short link to the full Google Maps address (Google hosts only, a few hops). */
async function expand(link: string): Promise<URL | null> {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  for (let hop = 0; hop < 5; hop++) {
    if (url.protocol !== "https:" || !GOOGLE_HOST.test(url.hostname)) return null;
    if (url.hostname === "consent.google.com" && url.searchParams.get("continue")) {
      url = new URL(url.searchParams.get("continue")!);
      continue;
    }
    if (url.hostname.endsWith("google.com") || url.hostname.endsWith("google.com.vn")) return url;
    const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(8000) }).catch(() => null);
    const next = res?.headers.get("location");
    if (!next) return null;
    url = new URL(next, url);
  }
  return null;
}

/** Coordinates written in the address itself. */
function coordsInUrl(url: URL): Spot | null {
  const s = decodeURIComponent(url.href);
  const m =
    s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || // the pin of a place page (better than the view centre)
    s.match(/[?&](?:q|query|ll|destination|center)=(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/) ||
    s.match(/\/search\/(-?\d+\.\d+),\s*\+?(-?\d+\.\d+)/) ||
    s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  return valid(lat, lng) ? { lat: round(lat), lng: round(lng), label: "" } : null;
}

/** The place a Google Maps link points at, or null when it can't be told. */
export async function locateMapLink(link: string): Promise<Located | null> {
  const url = await expand(link.trim()).catch(() => null);
  if (!url) return null;
  const q = url.searchParams.get("q") ?? url.searchParams.get("query") ?? "";
  const name = q.split(",").slice(0, 2).join(",").trim();
  const direct = coordsInUrl(url);
  if (direct) return { ...direct, label: name || "Theo link", source: "link" };
  if (!q) {
    // ".../maps/place/Tà+Xùa,+Sơn+La/..." without coordinates
    const place = url.pathname.match(/\/place\/([^/]+)/)?.[1];
    if (!place) return null;
    const hit = await lookupName(decodeURIComponent(place.replace(/\+/g, " ")));
    return hit && { ...hit, source: "name" };
  }
  const code = await fromPlusCode(q).catch(() => null);
  if (code) return code;
  const hit = await lookupName(q);
  return hit && { ...hit, label: name || hit.label, source: "name" };
}

/** A Google Maps link for a point (for a place that has a pin but no link). */
export const mapsLinkFor = (lat: number, lng: number) => `https://www.google.com/maps?q=${lat},${lng}`;
