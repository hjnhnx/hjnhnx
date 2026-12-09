"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** Search box that updates ?q= after the user pauses typing. */
export default function MomentSearch({ q, tag }: { q: string; tag: string }) {
  const router = useRouter();
  const [value, setValue] = useState(q);

  useEffect(() => {
    if (value.trim() === q) return;
    const t = setTimeout(() => {
      const params = new URLSearchParams();
      if (tag) params.set("tag", tag);
      if (value.trim()) params.set("q", value.trim());
      router.replace(`/moments${params.size ? `?${params}` : ""}`, { scroll: false });
    }, 400);
    return () => clearTimeout(t);
  }, [value, q, tag, router]);

  return (
    <div className="relative">
      <svg
        viewBox="0 0 24 24"
        className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-faint"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      >
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        maxLength={100}
        placeholder="Tìm theo nội dung, người đăng, tour"
        className="block w-full rounded-xl border border-line bg-surface py-3 pl-11 pr-3.5 outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
      />
    </div>
  );
}
