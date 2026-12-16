import Link from "next/link";
import type { ReactNode } from "react";
import MomentFeed from "@/components/moments/MomentFeed";
import MomentSearch from "@/components/moments/MomentSearch";
import { PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { momentFeed } from "@/lib/moment-feed";
import { newSeed } from "@/lib/moment-view";

export const metadata = { title: "Khoảnh khắc" };

/**
 * Every tour's moments, 20 at a time, more loaded on scroll. Without a filter the last week's come first
 * (newest first), then the rest at random; `seed` keeps it the same while scrolling (a new visit reshuffles).
 */
export default async function MomentsPage({ searchParams }: PageProps<"/moments">) {
  const sp = await searchParams;
  const tag = typeof sp.tag === "string" ? sp.tag : "";
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  const seed = Number(sp.seed) || newSeed();
  const viewer = await getCurrentUser();
  const feed = await momentFeed({ tag, q, seed, offset: 0 }, viewer);
  const query = { tag, q, seed };
  const withQ = (t: string) => `/moments?${new URLSearchParams({ ...(t ? { tag: t } : {}), ...(q ? { q } : {}) })}`;

  return (
    <>
      <PageHeader title="Khoảnh khắc" />
      <div className="sticky top-14 z-[5] space-y-2 border-b border-line bg-bg/95 px-4 py-2.5 backdrop-blur">
        <MomentSearch q={q} tag={tag} />
        {feed.tags.length > 0 && (
          <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
            <Chip href={withQ("")} active={!tag}>
              Tất cả
            </Chip>
            {feed.tags.map((t) => (
              <Chip key={t} href={withQ(t)} active={tag === t}>
                #{t}
              </Chip>
            ))}
          </nav>
        )}
      </div>
      <div className="space-y-4 p-4">
        {(q || tag) && feed.total > 0 && <p className="text-sm text-dim">{feed.total} khoảnh khắc</p>}
        {/* Remount on a new query so the list restarts from page 1. */}
        <MomentFeed key={`${tag}|${q}|${seed}`} initial={feed.items} hasMore={feed.hasMore} query={query} />
      </div>
    </>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ring-1 ${
        active ? "bg-ember text-white ring-ember" : "text-gold ring-gold/30 active:bg-gold/10"
      }`}
    >
      {children}
    </Link>
  );
}
