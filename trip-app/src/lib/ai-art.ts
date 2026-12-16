import "server-only";

// Pictures drawn by an image AI: Cloudflare Workers AI (free each day up to a quota), FLUX.1 schnell by default.
// The account and its token come from the environment (CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_AI_TOKEN), never the client.

const MODEL = process.env.CLOUDFLARE_AI_MODEL || "@cf/black-forest-labs/flux-1-schnell";
/** At most this many pictures a day (per server instance: a guard, well under the free quota). */
const DAILY_CAP = 20;
const used = { day: "", n: 0 };

export const aiArtReady = () => !!(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_AI_TOKEN);

/** A picture for an English prompt, as a data: URL (JPEG); or an error to show. */
export async function drawPicture(prompt: string): Promise<{ image: string } | { error: string }> {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_AI_TOKEN;
  if (!account || !token) return { error: "Chưa cấu hình AI vẽ ảnh (CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_AI_TOKEN)" };
  const today = new Date().toISOString().slice(0, 10);
  if (used.day !== today) Object.assign(used, { day: today, n: 0 });
  if (used.n >= DAILY_CAP) return { error: `Hôm nay đã vẽ đủ ${DAILY_CAP} ảnh, mai vẽ tiếp nhé` };
  used.n++;
  try {
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${MODEL}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, steps: 8 }),
      signal: AbortSignal.timeout(45_000),
    });
    const body = (await res.json().catch(() => null)) as {
      success?: boolean;
      result?: { image?: string };
      errors?: { message?: string }[];
    } | null;
    const image = body?.result?.image;
    if (!res.ok || !body?.success || !image) {
      console.error("drawPicture", res.status, JSON.stringify(body?.errors ?? null));
      return { error: `AI vẽ lỗi (${res.status}${body?.errors?.[0]?.message ? `: ${body.errors[0].message.slice(0, 80)}` : ""})` };
    }
    return { image: `data:image/jpeg;base64,${image}` };
  } catch (e) {
    console.error("drawPicture", e);
    return { error: "AI vẽ quá lâu hoặc mất kết nối, thử lại nhé" };
  }
}
