import Link from "next/link";

/** "Tour đã tham gia": tour names, each opening the tour. Renders nothing when there are none. */
export default function JoinedTours({ tours }: { tours: { id: string; name: string }[] }) {
  if (tours.length === 0) return null;
  return (
    <section className="space-y-2">
      <h3 className="px-1 text-xs font-semibold uppercase tracking-wider text-gold">🏍 Tour đã tham gia ({tours.length})</h3>
      <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
        {tours.map((t) => (
          <li key={t.id}>
            <Link href={`/tours/${t.id}`} className="flex items-center justify-between gap-3 px-4 py-3 font-medium active:bg-raised">
              <span className="min-w-0 truncate">{t.name}</span>
              <span className="text-faint">›</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
