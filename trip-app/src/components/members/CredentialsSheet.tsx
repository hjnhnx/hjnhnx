"use client";

import { useState } from "react";
import type { Credentials } from "@/app/actions/members";
import Sheet from "@/components/Sheet";
import { Alert, Button } from "@/components/ui";
import { copyText } from "@/lib/copy";

/** Shows a freshly generated password once, with tap-to-copy. */
export default function CredentialsSheet({
  title,
  credentials,
  onClose,
}: {
  title: string;
  credentials: Credentials | null;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState<"password" | "message" | "failed" | null>(null);
  if (!credentials) return null;
  const { name, phone, password } = credentials;

  const message = [
    `Tài khoản Ride or Die của ${name}`,
    `Số điện thoại: ${phone}`,
    `Mật khẩu: ${password}`,
    `Đăng nhập tại: ${window.location.origin}/login`,
    "Lần đầu đăng nhập bạn sẽ được yêu cầu cập nhật hồ sơ và đặt mật khẩu mới.",
  ].join("\n");

  const copy = async (what: "password" | "message") => {
    const ok = await copyText(what === "password" ? password : message);
    setCopied(ok ? what : "failed");
  };

  return (
    <Sheet open title={title} onClose={onClose}>
      <p className="mt-1 text-center text-dim">
        {name} · {phone}
      </p>

      <button
        type="button"
        onClick={() => copy("password")}
        className="mt-5 block w-full rounded-2xl border border-dashed border-ember/60 bg-ember/10 px-4 py-5 text-center active:scale-[0.98]"
      >
        <span className="block font-mono text-4xl font-bold tracking-[0.3em] text-ember">{password}</span>
        <span className="mt-2 block text-sm text-dim">
          {copied === "password" ? "✓ Đã sao chép mật khẩu" : "Chạm để sao chép mật khẩu"}
        </span>
      </button>

      <div className="mt-4 space-y-3">
        <Alert kind="info">
          Mật khẩu <b>chỉ hiển thị một lần</b>. Hãy gửi cho thành viên trước khi đóng.
        </Alert>
        {copied === "failed" && <Alert>Không sao chép được, hãy chép tay mật khẩu ở trên.</Alert>}
        <Button variant="secondary" className="w-full" onClick={() => copy("message")}>
          {copied === "message" ? "✓ Đã sao chép tin nhắn" : "Sao chép tin nhắn gửi thành viên"}
        </Button>
        <Button className="w-full" onClick={onClose}>
          Xong
        </Button>
      </div>
    </Sheet>
  );
}
