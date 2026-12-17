"use client";

import Link from "next/link";
import { useOnline } from "@/lib/use-online";

/** Under a solo game, for someone not logged in; with no signal (the copy kept by sw.js), just that it's offline. */
export default function GuestBanner({ url }: { url: string }) {
  const online = useOnline();
  return (
    <p className="rounded-2xl bg-surface p-3 text-sm text-dim ring-1 ring-line">
      {online ? (
        <>
          🔑 Bạn đang chơi không đăng nhập: kỷ lục chỉ lưu trên máy này.{" "}
          <Link href={`/login?next=${encodeURIComponent(url)}`} className="font-semibold text-gold">
            Đăng nhập
          </Link>{" "}
          để lưu điểm và đua bảng xếp hạng cùng nhóm.
        </>
      ) : (
        <>📴 Bạn đang chơi offline: kỷ lục và bá khí chỉ lưu trên máy này, không cộng vào tài khoản.</>
      )}
    </p>
  );
}
