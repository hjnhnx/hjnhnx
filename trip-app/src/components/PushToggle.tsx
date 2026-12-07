"use client";

import { useEffect, useState } from "react";
import { subscribePush, testPush, unsubscribePush } from "@/app/actions/push";
import { Alert, Button } from "@/components/ui";

type State = "loading" | "insecure" | "unsupported" | "ios-install" | "denied" | "off" | "on";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function keyBytes(base64: string) {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isInstalled() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
}

async function currentSubscription() {
  const reg = await navigator.serviceWorker.getRegistration("/");
  return (await reg?.pushManager.getSubscription()) ?? null;
}

async function detect(): Promise<State> {
  // Push needs https (or localhost): the LAN dev address (http://192.168…) can't use it.
  if (!window.isSecureContext) return "insecure";
  const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  // iPhone: push only works in the app added to the Home Screen (iOS 16.4+).
  if (isIOS() && !isInstalled()) return "ios-install";
  if (!supported || !KEY) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  const sub = await currentSubscription();
  if (sub) {
    await subscribePush(sub.toJSON()).catch(() => {}); // make sure the server still has it
    return "on";
  }
  return "off";
}

/** Profile: turn push notifications on/off for this device. */
export default function PushToggle() {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  useEffect(() => {
    detect().then(setState, () => setState("unsupported"));
  }, []);

  const enable = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setState(perm === "denied" ? "denied" : "off");
        return;
      }
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(KEY) }));
      const r = await subscribePush(sub.toJSON());
      if ("error" in r) return setMsg({ kind: "error", text: r.error });
      setState("on");
      setMsg({ kind: "success", text: "Đã bật thông báo trên máy này" });
    } catch {
      setMsg({ kind: "error", text: "Không bật được thông báo trên trình duyệt này" });
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const sub = await currentSubscription();
      if (sub) {
        await unsubscribePush(sub.endpoint);
        await sub.unsubscribe();
      }
      setState("off");
    } finally {
      setBusy(false);
    }
  };

  const test = async () => {
    setBusy(true);
    setMsg(null);
    const r = await testPush();
    setBusy(false);
    setMsg("error" in r ? { kind: "error", text: r.error } : { kind: "success", text: "Đã gửi, chờ vài giây nhé" });
  };

  return (
    <div className="space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-line">
      <div className="flex items-center gap-3">
        <span className="text-2xl">🔔</span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Thông báo</p>
          <p className="text-sm text-dim">
            {state === "on"
              ? "Đang bật trên máy này"
              : state === "denied"
                ? "Đang bị chặn trong cài đặt"
                : "Báo khi có tour mới, khoản chi được duyệt…"}
          </p>
        </div>
        {state === "on" && (
          <Button variant="secondary" className="!px-3 !py-2 text-sm" disabled={busy} onClick={disable}>
            Tắt
          </Button>
        )}
        {state === "off" && (
          <Button className="!px-3 !py-2 text-sm" disabled={busy} onClick={enable}>
            {busy ? "…" : "Bật"}
          </Button>
        )}
      </div>

      {state === "on" && (
        <button type="button" disabled={busy} onClick={test} className="text-sm font-semibold text-ember disabled:opacity-50">
          Gửi thử một thông báo
        </button>
      )}
      {state === "ios-install" && (
        <div className="space-y-1 rounded-xl bg-raised p-3 text-sm text-ink/85">
          <p className="font-semibold">iPhone cần cài app vào màn hình chính:</p>
          <ol className="list-decimal space-y-0.5 pl-5">
            <li>
              Mở trang này bằng <b>Safari</b>, bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên ↑).
            </li>
            <li>
              Chọn <b>Thêm vào MH chính</b> (Add to Home Screen).
            </li>
            <li>
              Mở app <b>Ride or Die</b> từ màn hình chính, vào <b>Hồ sơ</b> và bấm <b>Bật</b>.
            </li>
          </ol>
          <p className="text-xs text-dim">Cần iOS 16.4 trở lên.</p>
        </div>
      )}
      {state === "denied" && (
        <p className="text-sm text-dim">
          Bạn đã chặn thông báo. Mở cài đặt trình duyệt (hoặc Cài đặt → Thông báo trên điện thoại), cho phép Ride or Die rồi tải lại
          trang.
        </p>
      )}
      {state === "unsupported" && <p className="text-sm text-dim">Trình duyệt này chưa hỗ trợ thông báo.</p>}
      {state === "insecure" && (
        <p className="text-sm text-dim">Thông báo chỉ bật được trên bản chính thức (địa chỉ https), không dùng được qua địa chỉ thử nghiệm.</p>
      )}
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
    </div>
  );
}
