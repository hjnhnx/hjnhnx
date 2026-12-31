"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { sendSos } from "@/app/actions/sos";
import Sheet from "@/components/Sheet";
import { PushSetup } from "@/components/PushNudge";
import { Alert, Button } from "@/components/ui";
import { mapsUrl, SOS_KINDS, type SosKind } from "@/lib/sos";

type Loc = { status: "loading" } | { status: "ok"; lat: number; lng: number; accuracy: number } | { status: "error"; message: string };
type Sent = { id: string; devices: number };
/** An open SOS this user should know about, worded on the server. */
export type SosAlertItem = { id: string; icon: string; text: string; meta: string };

const LOCATE_ERRORS: Record<number, string> = {
  1: "Bạn chưa cho phép dùng vị trí (bật lại trong Cài đặt của trình duyệt).",
  2: "Không bắt được vị trí, thử ra chỗ thoáng hơn.",
  3: "Lấy vị trí quá lâu.",
};

/**
 * The SOS button, floating over the pages just above the assistant's 🤖 (and as big):  pick what happened, the phone's GPS position is taken, and the tour's people
 * and admins get an urgent notification with the map. SMS / 115 stay at hand when there is
 * no signal for the notification.
 */
export default function SosButton({
  canSend,
  watching = false,
  tourName,
  myName,
  smsPhones,
  alerts = [],
}: {
  canSend: boolean; // on an ongoing tour
  watching?: boolean; // an admin while some tour is on (sees its SOS, can't report)
  alerts?: SosAlertItem[]; // open SOS, listed at the top of the sheet
  tourName?: string;
  myName: string;
  smsPhones: string[]; // admins and leaders, for the SMS fallback
}) {
  const router = useRouter();
  const canReport = canSend; // only the tour's people report; others (admins) see the open SOS
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<SosKind | null>(null);
  const [loc, setLoc] = useState<Loc>({ status: "loading" });
  const [sent, setSent] = useState<Sent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const locate = () => {
    setLoc({ status: "loading" });
    if (!navigator.geolocation) return setLoc({ status: "error", message: "Máy không hỗ trợ lấy vị trí." });
    if (!window.isSecureContext) return setLoc({ status: "error", message: "Vị trí chỉ lấy được trên bản https của app." });
    navigator.geolocation.getCurrentPosition(
      (p) => setLoc({ status: "ok", lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      (e) => setLoc({ status: "error", message: LOCATE_ERRORS[e.code] ?? "Không lấy được vị trí." }),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 },
    );
  };

  const openSheet = () => {
    setKind(null);
    setSent(null);
    setError(null);
    setOpen(true);
    if (canReport) locate(); // start right away: by the time a kind is picked the position is usually ready
  };

  const send = () =>
    start(async () => {
      setError(null);
      try {
        const where = loc.status === "ok" ? { lat: loc.lat, lng: loc.lng, accuracy: loc.accuracy } : null;
        const r = await sendSos(kind!, where);
        if ("error" in r) return setError(r.error);
        setSent(r);
        router.refresh();
      } catch {
        setError("Không gửi được (mất mạng?). Hãy gửi SMS hoặc gọi điện ngay.");
      }
    });

  const k = kind ? SOS_KINDS[kind] : null;
  const smsBody = k
    ? `🆘 ${myName}: ${k.label}${tourName ? ` (${tourName})` : ""}.${loc.status === "ok" ? ` Vị trí: ${mapsUrl(loc.lat.toFixed(6), loc.lng.toFixed(6))}` : ""}`
    : "";
  const smsHref = `sms:${smsPhones.join(",")}?&body=${encodeURIComponent(smsBody)}`;

  const fallback = (
    <div className="grid grid-cols-2 gap-2">
      <a href={smsHref} className="flex items-center justify-center rounded-xl py-3 font-semibold ring-1 ring-line active:bg-raised">
        ✉️ Gửi SMS
      </a>
      <a
        href="tel:115"
        className="flex items-center justify-center rounded-xl py-3 font-semibold text-danger ring-1 ring-danger/40 active:bg-danger/10"
      >
        📞 Gọi 115
      </a>
    </div>
  );

  return (
    <>
      {/* A red circle over the pages, right above the assistant's 🤖 (the same size, the same right edge). */}
      <button
        type="button"
        onClick={openSheet}
        aria-label="SOS: báo sự cố cho cả đoàn"
        className="fixed z-30 flex h-12 w-12 items-center justify-center rounded-full bg-danger text-sm font-black text-white shadow-lg shadow-danger/40 ring-2 ring-white/10 active:scale-95"
        style={{
          bottom: "calc(5.25rem - 10px + 3rem + 0.75rem + env(safe-area-inset-bottom))",
          right: "max(0.75rem, calc((100vw - 28rem) / 2 + 0.75rem))",
        }}
      >
        {alerts.length > 0 && <span className="absolute inset-0 animate-ping rounded-full bg-danger/60" />}
        <span className="relative">SOS</span>
        {alerts.length > 0 && (
          <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-white px-1 text-xs font-bold leading-5 text-danger">
            {alerts.length}
          </span>
        )}
      </button>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={sent ? "Đã gửi SOS" : canReport ? "🆘 Bạn cần hỗ trợ gì?" : "🆘 SOS"}
        locked={pending}
      >
        {sent ? (
          <div className="space-y-3">
            <Alert kind="success">
              Đã báo cho cả đoàn{tourName ? ` ${tourName}` : ""} và admin
              {sent.devices > 0 ? ` (${sent.devices} thiết bị nhận được).` : "."}
            </Alert>
            {sent.devices === 0 && (
              <Alert kind="info">Chưa máy nào nhận được thông báo (có thể mọi người chưa bật thông báo). Hãy gửi SMS hoặc gọi điện.</Alert>
            )}
            <Link
              href={`/sos/${sent.id}`}
              onClick={() => setOpen(false)}
              className="flex items-center justify-center rounded-xl bg-danger py-3 font-semibold text-white active:bg-danger/80"
            >
              Xem SOS và ai đang tới
            </Link>
            {fallback}
          </div>
        ) : !k ? (
          <div className="space-y-3">
            {alerts.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-danger">Đang cần hỗ trợ</p>
                {alerts.map((a) => (
                  <Link
                    key={a.id}
                    href={`/sos/${a.id}`}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl bg-danger/15 px-3 py-2.5 ring-1 ring-danger/40 active:bg-danger/25"
                  >
                    <span className="text-2xl">{a.icon}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{a.text}</span>
                      <span className="block text-xs text-dim">{a.meta}</span>
                    </span>
                    <span className="text-danger">›</span>
                  </Link>
                ))}
              </div>
            )}
            {!canReport ? (
              <Alert kind="info">
                {alerts.length > 0
                  ? "Bạn không tham gia tour đang diễn ra nên không báo sự cố được, nhưng vẫn xem và hỗ trợ được các SOS ở trên."
                  : watching
                    ? "Bạn không tham gia tour đang diễn ra nên không báo sự cố được. Khi có ai trong đoàn gửi SOS, bạn sẽ thấy ở đây."
                    : "Bạn đang không ở trong tour nào đang diễn ra nên nút SOS chưa có tác dụng. Khi đang đi tour, bấm nút này để báo sự cố cho cả đoàn."}
              </Alert>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(SOS_KINDS) as SosKind[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setKind(key)}
                      className="flex flex-col items-center gap-1 rounded-2xl bg-raised py-5 font-semibold ring-1 ring-line active:bg-danger/15"
                    >
                      <span className="text-3xl">{SOS_KINDS[key].icon}</span>
                      {SOS_KINDS[key].label}
                    </button>
                  ))}
                </div>
                <p className="text-center text-xs text-dim">Chọn sự cố, app gửi kèm vị trí của bạn cho người trong tour và admin.</p>
              </>
            )}
            {/* this device would miss the group's SOS: install the app / turn notifications on */}
            <PushSetup boxed />
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-center text-2xl font-bold">
              {k.icon} {k.label}
            </p>
            <div className="rounded-xl bg-raised px-3 py-2.5 text-sm ring-1 ring-line">
              {loc.status === "loading" && <span className="text-dim">📍 Đang lấy vị trí…</span>}
              {loc.status === "ok" && (
                <span>
                  📍 Đã có vị trí (sai số khoảng {Math.round(loc.accuracy)}m) ·{" "}
                  <a href={mapsUrl(loc.lat, loc.lng)} target="_blank" rel="noopener noreferrer" className="font-semibold text-sky-300">
                    xem
                  </a>
                </span>
              )}
              {loc.status === "error" && (
                <span className="text-gold">
                  ⚠️ {loc.message}{" "}
                  <button type="button" onClick={locate} className="font-semibold text-ember underline">
                    Thử lại
                  </button>
                  <br />
                  <span className="text-dim">Vẫn gửi được SOS, chỉ là không kèm vị trí.</span>
                </span>
              )}
            </div>
            {error && <Alert>{error}</Alert>}
            <Button
              variant="danger"
              className="w-full !py-4 text-lg"
              disabled={pending || loc.status === "loading" || !canReport}
              onClick={send}
            >
              {pending ? "Đang gửi…" : loc.status === "loading" ? "Đang lấy vị trí…" : "🆘 Gửi SOS cho cả đoàn"}
            </Button>
            {fallback}
            <button
              type="button"
              disabled={pending}
              onClick={() => setKind(null)}
              className="block w-full py-1 text-center text-sm text-dim"
            >
              ‹ Chọn lại sự cố
            </button>
          </div>
        )}
      </Sheet>
    </>
  );
}
