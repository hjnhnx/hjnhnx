"use client";

import Link from "next/link";
import { useOnline } from "@/lib/use-online";

/** Under a solo game's result, for someone not logged in (or playing with no signal). */
export default function GuestNote({ url }: { url: string }) {
  const online = useOnline();
  if (!online) return <p className="text-xs text-dim">📴 Đang chơi offline nên kỷ lục chỉ lưu trên máy này.</p>;
  return (
    <p className="text-xs text-dim">
      Chưa đăng nhập nên kỷ lục chỉ lưu trên máy này.{" "}
      <Link href={`/login?next=${encodeURIComponent(url)}`} className="font-semibold text-gold">
        Đăng nhập để lên bảng xếp hạng ›
      </Link>
    </p>
  );
}
