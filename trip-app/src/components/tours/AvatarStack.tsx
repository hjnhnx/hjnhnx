import Avatar from "@/components/Avatar";

/** Overlapping avatars with a "+N" bubble. */
export default function AvatarStack({
  people,
  max = 5,
  size = 28,
}: {
  people: { id: string; avatarUrl: string }[];
  max?: number;
  size?: number;
}) {
  const shown = people.slice(0, max);
  const more = people.length - shown.length;
  return (
    <div className="flex items-center">
      {shown.map((p, i) => (
        <span key={p.id} className="rounded-full ring-2 ring-surface" style={{ marginLeft: i ? -size / 3 : 0 }}>
          <Avatar url={p.avatarUrl} size={size} />
        </span>
      ))}
      {more > 0 && (
        <span
          className="flex items-center justify-center rounded-full bg-raised text-[11px] font-semibold text-dim ring-2 ring-surface"
          style={{ width: size, height: size, marginLeft: -size / 3 }}
        >
          +{more}
        </span>
      )}
    </div>
  );
}
