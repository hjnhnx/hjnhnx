import { SOCIAL_LABELS, socialUrl, type Social } from "@/lib/social";
import { SOCIAL_ICON_PATHS } from "@/lib/social-icons";

const ORDER: Social[] = ["facebook", "instagram", "tiktok", "x"];

/** Row of round brand icons; only networks the user filled in are shown. */
export default function SocialLinks({ user }: { user: Record<Social, string> }) {
  const links = ORDER.map((k) => ({ k, url: socialUrl(k, user[k]) })).filter((l) => l.url);
  if (!links.length) return null;

  return (
    <div className="flex justify-center gap-3">
      {links.map(({ k, url }) => (
        <a
          key={k}
          href={url!}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={SOCIAL_LABELS[k]}
          title={SOCIAL_LABELS[k]}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-raised text-ink ring-1 ring-line transition active:scale-95 active:text-ember"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
            <path d={SOCIAL_ICON_PATHS[k]} />
          </svg>
        </a>
      ))}
    </div>
  );
}
