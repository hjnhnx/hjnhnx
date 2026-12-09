"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Sheet from "@/components/Sheet";
import { Alert, Button } from "@/components/ui";
import { currentSubscription, enablePush, isInstalled, isIOS, pushSupported } from "@/lib/push-client";

/** "install": open in a browser tab; "enable"/"denied": the installed app without notifications. */
type Need = "install" | "enable" | "denied";
type Platform = "ios" | "android" | "mac" | "desktop";

const HIDE_KEY = "push-nudge-hidden-until";
const HIDE_DAYS = 3;

/** Chrome/Edge on Android and desktop offer a one-tap install through this event. */
type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

// The install prompt fires once per page load: keep it here so every PushSetup can use it.
let deferred: InstallPrompt | null = null;
const promptListeners = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // keep it for our own button
    deferred = e as InstallPrompt;
    promptListeners.forEach((f) => f());
  });
}

function platform(): Platform {
  if (isIOS()) return "ios";
  if (/Android/i.test(navigator.userAgent)) return "android";
  if (/Macintosh/i.test(navigator.userAgent)) return "mac";
  return "desktop";
}

async function need(respectHide = true): Promise<Need | null> {
  // Push needs https: nothing to suggest on the LAN dev address.
  if (!window.isSecureContext) return null;
  if (respectHide && Number(localStorage.getItem(HIDE_KEY) ?? 0) > Date.now()) return null;
  const installed = isInstalled();
  // iPhone browsers can't take push at all; elsewhere a browser tab with push already on is fine.
  if (!installed && (isIOS() || !pushSupported())) return "install";
  if (!pushSupported()) return null;
  if (Notification.permission === "denied") return installed ? "denied" : "install";
  if (await currentSubscription()) return null;
  return installed ? "enable" : "install";
}

const B = ({ children }: { children: ReactNode }) => <b className="font-semibold text-ink">{children}</b>;

/** Why it matters, in both sheets: SOS first. */
function Why() {
  return (
    <div className="space-y-2 rounded-xl bg-danger/10 p-3 text-sm ring-1 ring-danger/30">
      <p className="font-semibold text-danger">🆘 Để không bỏ lỡ SOS của anh em</p>
      <ul className="list-disc space-y-1 pl-5 text-ink/85">
        <li>
          Khi ai trong đoàn bấm SOS (hỏng xe, ngã xe, lạc, hết xăng), máy bạn rung và hiện thông báo ngay, bấm vào là thấy vị trí và chỉ
          đường tới.
        </li>
        <li>Khi chính bạn gặp sự cố, bạn biết ai đang tới giúp.</li>
        <li>Ngoài ra: tour mới, khoản chi được duyệt, sinh nhật anh em…</li>
      </ul>
    </div>
  );
}

function InstallSteps({ os, canPrompt, onPrompt }: { os: Platform; canPrompt: boolean; onPrompt: () => void }) {
  return (
    <div className="space-y-2 text-sm text-ink/85">
      {canPrompt && (
        <Button className="w-full" onClick={onPrompt}>
          📲 Cài app Ride or Die
        </Button>
      )}
      {os === "ios" && (
        <>
          <p className="font-semibold">Trên iPhone / iPad (iOS 16.4 trở lên):</p>
          <ol className="list-decimal space-y-1 pl-5">
            <li>
              Mở trang này bằng <B>Safari</B>, bấm nút <B>Chia sẻ</B> (ô vuông có mũi tên ↑).
            </li>
            <li>
              Kéo xuống, chọn <B>Thêm vào MH chính</B> (Add to Home Screen) rồi bấm <B>Thêm</B>.
            </li>
            <li>
              Mở app <B>Ride or Die</B> từ màn hình chính, bấm dòng <B>🔔 Vì sao nên bật thông báo?</B> trên menu và bấm <B>Bật</B>.
            </li>
          </ol>
        </>
      )}
      {os === "android" && (
        <>
          <p className="font-semibold">{canPrompt ? "Hoặc cài bằng tay trên Android:" : "Trên Android:"}</p>
          <ol className="list-decimal space-y-1 pl-5">
            <li>
              Mở trang này bằng <B>Chrome</B>, bấm nút <B>⋮</B> góc trên bên phải.
            </li>
            <li>
              Chọn <B>Cài đặt ứng dụng</B> (hoặc <B>Thêm vào màn hình chính</B>) rồi bấm <B>Cài đặt</B>.
            </li>
            <li>
              Mở app <B>Ride or Die</B> từ màn hình chính, bấm dòng <B>🔔 Vì sao nên bật thông báo?</B> trên menu và bấm <B>Bật</B>.
            </li>
          </ol>
          <p className="text-xs text-dim">Trình duyệt Samsung: nút ≡ → Thêm trang vào → Màn hình chờ.</p>
        </>
      )}
      {os === "mac" && (
        <>
          <p className="font-semibold">{canPrompt ? "Hoặc cài bằng tay trên Mac:" : "Trên Mac:"}</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <B>Safari</B>: menu <B>Tệp</B> (File) → <B>Thêm vào Dock</B> (Add to Dock).
            </li>
            <li>
              <B>Chrome / Edge</B>: bấm biểu tượng cài đặt ở cuối thanh địa chỉ, hoặc menu <B>⋮</B> → <B>Cài đặt Ride or Die</B>.
            </li>
          </ul>
        </>
      )}
      {os === "desktop" && (
        <>
          <p className="font-semibold">{canPrompt ? "Hoặc cài bằng tay trên máy tính:" : "Trên máy tính:"}</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <B>Chrome / Edge</B>: bấm biểu tượng cài đặt ở cuối thanh địa chỉ, hoặc menu <B>⋮</B> → <B>Cài đặt Ride or Die</B>.
            </li>
            <li>Firefox chưa cài được app, hãy dùng Chrome hoặc Edge.</li>
          </ul>
        </>
      )}
    </div>
  );
}

/**
 * What this device still needs to receive SOS: install steps (for this phone/computer), a button
 * to turn notifications on, or how to unblock them. Nothing once it's all set.
 */
export function PushSetup({ boxed = false, onDone }: { boxed?: boolean; onDone?: () => void }) {
  const [state, setState] = useState<Need | null>(null);
  const [os, setOs] = useState<Platform>("desktop");
  const [installPrompt, setInstallPrompt] = useState<InstallPrompt | null>(deferred);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    need(false).then(
      (n) => {
        setOs(platform());
        setState(n);
      },
      () => setState(null),
    );
    const onPrompt = () => setInstallPrompt(deferred);
    const onInstalled = () => {
      setState(null);
      onDone?.();
    };
    promptListeners.add(onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      promptListeners.delete(onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [onDone]);

  if (!state) return null;

  const enable = async () => {
    setBusy(true);
    setError(null);
    const r = await enablePush();
    setBusy(false);
    if ("denied" in r) return setState("denied");
    if ("error" in r) return setError(r.error);
    setState(null);
    onDone?.();
  };

  const install = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    deferred = null;
    setInstallPrompt(null);
    if (outcome === "accepted") onDone?.();
  };

  return (
    <div className={boxed ? "space-y-3 rounded-2xl bg-gold/10 p-3 ring-1 ring-gold/30" : "space-y-3"}>
      {boxed && (
        <p className="text-sm font-semibold text-gold">
          {state === "install" ? "📲 Cài app để nhận SOS của anh em" : "🔔 Máy này chưa bật thông báo nên sẽ không nhận được SOS"}
        </p>
      )}
      {state === "install" && (
        <>
          <p className="text-sm text-dim">
            {os === "ios"
              ? "Trên iPhone, chỉ app đã cài vào màn hình chính mới nhận được thông báo."
              : "Cài app lên máy để mở nhanh như app thường và nhận thông báo kể cả khi không mở trang."}
          </p>
          <InstallSteps os={os} canPrompt={!!installPrompt} onPrompt={install} />
        </>
      )}
      {state === "enable" && (
        <Button className="w-full !py-3.5" disabled={busy} onClick={enable}>
          {busy ? "Đang bật…" : "🔔 Bật thông báo trên máy này"}
        </Button>
      )}
      {state === "denied" && (
        <Alert kind="info">
          Máy đang chặn thông báo của app. Vào <b>Cài đặt</b> của điện thoại → <b>Thông báo</b> → <b>Ride or Die</b>, cho phép rồi mở lại
          app.
        </Alert>
      )}
      {error && <Alert>{error}</Alert>}
    </div>
  );
}

/**
 * A line above the bottom menu for logged-in people who would miss an SOS: it opens why it
 * matters and PushSetup. "×" hides it for a few days.
 */
export default function PushNudge() {
  const [state, setState] = useState<Need | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    need().then(setState, () => setState(null));
  }, []);

  const done = useCallback(() => {
    setState(null);
    setOpen(false);
  }, []);

  if (!state) return null;

  const hide = () => {
    localStorage.setItem(HIDE_KEY, String(Date.now() + HIDE_DAYS * 86_400_000));
    done();
  };

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-md justify-center px-4">
        <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-raised/95 py-1 pl-3.5 pr-1 text-sm shadow-lg ring-1 ring-gold/40 backdrop-blur">
          <button type="button" onClick={() => setOpen(true)} className="font-semibold text-gold">
            {state === "install" ? "📲 Cài app để nhận SOS của anh em" : "🔔 Vì sao nên bật thông báo?"}
          </button>
          <button
            type="button"
            onClick={hide}
            aria-label="Ẩn vài ngày"
            className="flex h-7 w-7 items-center justify-center rounded-full text-dim active:bg-line"
          >
            ✕
          </button>
        </div>
      </div>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={state === "install" ? "📲 Cài app Ride or Die" : "🔔 Vì sao nên bật thông báo?"}
      >
        <div className="space-y-3">
          <Why />
          <PushSetup onDone={done} />
          <button type="button" onClick={hide} className="block w-full py-1 text-center text-sm text-dim">
            Để sau, nhắc lại sau {HIDE_DAYS} ngày
          </button>
        </div>
      </Sheet>
    </>
  );
}
