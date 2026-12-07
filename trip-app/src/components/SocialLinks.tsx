import { SOCIAL_LABELS, socialAction, type Social } from "@/lib/social";
import { SOCIAL_ICON_PATHS } from "@/lib/social-icons";
import SocialCopyButton from "./SocialCopyButton";

const ORDER: Social[] = ["facebook", "instagram", "tiktok", "x"];
const ITEM =
  "flex h-11 w-11 items-center justify-center rounded-full bg-raised text-ink ring-1 ring-line transition active:scale-95 active:text-ember";

/** Row of round brand icons; only networks the user filled in are shown. */
export default function SocialLinks({ user }: { user: Record<Social, string> }) {
  const items = ORDER.map((k) => ({ k, action: socialAction(k, user[k] ?? "") })).filter((l) => l.action);
  if (!items.length) return null;

  return (
    <div className="flex justify-center gap-3">
      {items.map(({ k, action }) => {
        const icon = (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
            <path d={SOCIAL_ICON_PATHS[k]} />
          </svg>
        );
        return action && "open" in action ? (
          <a
            key={k}
            href={action.open}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={SOCIAL_LABELS[k]}
            title={SOCIAL_LABELS[k]}
            className={ITEM}
          >
            {icon}
          </a>
        ) : (
          <SocialCopyButton key={k} label={SOCIAL_LABELS[k]} text={action!.copy} className={ITEM}>
            {icon}
          </SocialCopyButton>
        );
      })}
    </div>
  );
}
