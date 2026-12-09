import Link from "next/link";

/** Under a solo game's result, for someone not logged in. */
export default function GuestNote({ url }: { url: string }) {
  return (
    <p className="text-xs text-dim">
      Chưa đăng nhập nên kỷ lục chỉ lưu trên máy này.{" "}
      <Link href={`/login?next=${encodeURIComponent(url)}`} className="font-semibold text-gold">
        Đăng nhập để lên bảng xếp hạng ›
      </Link>
    </p>
  );
}
