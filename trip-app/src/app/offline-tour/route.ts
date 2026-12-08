import { getCurrentUser } from "@/lib/auth";
import { offlineTourHtml } from "@/lib/offline-tour";

/**
 * The page kept on the phone for when there is no signal (see OfflineSaver and sw.js):
 * 204 when there is no tour to keep, so the saved copy gets dropped.
 */
export async function GET() {
  const user = await getCurrentUser();
  const html = user && !user.isFirstLogin ? await offlineTourHtml(user) : null;
  if (!html) return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
