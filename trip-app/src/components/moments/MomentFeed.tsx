"use client";

import { useEffect, useRef, useState } from "react";
import { loadMoreMoments } from "@/app/actions/moments";
import MomentCard, { type MomentView } from "./MomentCard";

type Query = { tag: string; q: string; seed: number };

/** Feed that loads the next page when the bottom comes into view. */
export default function MomentFeed({ initial, hasMore: initialHasMore, query }: { initial: MomentView[]; hasMore: boolean; query: Query }) {
  const [items, setItems] = useState(initial);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting || busy.current) return;
        busy.current = true;
        setLoading(true);
        setError(false);
        try {
          const r = await loadMoreMoments({ ...query, offset: items.length });
          // Skip anything already shown (e.g. a post added meanwhile shifted the pages).
          setItems((list) => [...list, ...r.items.filter((m) => !list.some((x) => x.id === m.id))]);
          setHasMore(r.hasMore);
        } catch {
          setError(true);
        } finally {
          busy.current = false;
          setLoading(false);
        }
      },
      { rootMargin: "600px 0px" }, // start a little before the very end
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, items.length, query]);

  if (items.length === 0) {
    return (
      <p className="py-16 text-center text-dim">
        {query.q ? `Không tìm thấy khoảnh khắc nào cho “${query.q}”` : "Chưa có khoảnh khắc nào"}
      </p>
    );
  }

  return (
    <>
      {items.map((m) => (
        <MomentCard key={m.id} m={m} />
      ))}
      <div ref={sentinel} className="py-4 text-center text-sm text-dim">
        {loading
          ? "Đang tải thêm…"
          : error
            ? "Không tải được, cuộn lại để thử lần nữa"
            : !hasMore && items.length > 3
              ? "Đã hết khoảnh khắc"
              : ""}
      </div>
    </>
  );
}
