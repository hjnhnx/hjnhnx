import type { SoloGameId } from "@/lib/solo-games";
import type { GameId } from "./useGameRoom";

/** A rider up on the back wheel, facing right (Bốc Đầu, Song đấu). */
const BIKE = (
  <>
    <circle cx="14" cy="36" r="7" fill="none" stroke="#fff" strokeWidth="3" />
    <circle cx="35" cy="22" r="6.5" fill="none" stroke="#fff" strokeWidth="3" />
    <path d="M14 36 L23 31" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    <path d="M35 22 L30.5 13.5 L27.5 13.5" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M18.5 30 L23 24 L31.5 18.5 L33.5 21.5 L26 31.5 Z" fill="#fde68a" stroke="#7c2d12" strokeWidth="1" strokeLinejoin="round" />
    <path d="M20.5 25.5 L24.5 31" stroke="#18181b" strokeWidth="3" strokeLinecap="round" />
    <path d="M20.5 25.5 L22 16.5" stroke="#18181b" strokeWidth="4" strokeLinecap="round" />
    <path d="M22 18 L29 14.5" stroke="#18181b" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="22.5" cy="12" r="4" fill="#fff" />
    <path d="M23.5 10.5 H26.5 V13 H23.5 Z" fill="#18181b" />
  </>
);

/**
 * The games' icon set: one rounded tile each, its own colour (a dark-to-bright gradient), the same light line art on it
 * (white, a warm gold for what matters). The emoji stay for texts (titles, shares); these go on the cards.
 */
const ICONS: Record<SoloGameId | GameId, { from: string; to: string; art: React.ReactNode }> = {
  // Vượt Đèo: two peaks, a sun, the pass road winding up
  pass: {
    from: "#0c4a6e",
    to: "#0ea5e9",
    art: (
      <>
        <circle cx="37" cy="12" r="4" fill="#fde68a" />
        <path d="M2 40 L15 18 L22 28 L31 13 L46 40 Z" fill="#bae6fd" />
        <path d="M31 13 L27.5 19 L31 17.5 L34.5 19.5 Z M15 18 L12 23 L15 21.5 L18 23.5 Z" fill="#fff" />
        <path d="M18 48 C18 41 30 42 28 36 S20 31 23 27" fill="none" stroke="#1f2937" strokeWidth="5" strokeLinecap="round" />
        <path d="M18 48 C18 41 30 42 28 36 S20 31 23 27" fill="none" stroke="#fde68a" strokeWidth="1.2" strokeDasharray="2 2" />
      </>
    ),
  },
  // Bốc Đầu: a rider up on the back wheel, speed lines behind
  moto: {
    from: "#7c2d12",
    to: "#f26a21",
    art: (
      <>
        <path d="M2 30 H8 M3 36 H7 M9 44 H44" stroke="#fff" strokeOpacity=".55" strokeWidth="2" strokeLinecap="round" />
        {BIKE}
      </>
    ),
  },
  // Ghép Xế: a board of tiles, two the same joined by a line bent twice
  ghep: {
    from: "#3b0764",
    to: "#8b5cf6",
    art: (
      <>
        <rect x="7" y="7" width="13" height="13" rx="3" fill="#fde68a" />
        <rect x="28" y="7" width="13" height="13" rx="3" fill="#fff" fillOpacity=".3" />
        <rect x="7" y="28" width="13" height="13" rx="3" fill="#fff" fillOpacity=".3" />
        <rect x="28" y="28" width="13" height="13" rx="3" fill="#fde68a" />
        <path d="M13.5 20 V24 H34.5 V28" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="13.5" cy="13.5" r="3" fill="#3b0764" />
        <circle cx="34.5" cy="34.5" r="3" fill="#3b0764" />
      </>
    ),
  },
  // Lên Đời: the 2048 tile, going up
  lendoi: {
    from: "#14532d",
    to: "#22c55e",
    art: (
      <>
        <path
          d="M15 15 L24 7 L33 15 M15 21 L24 13 L33 21"
          fill="none"
          stroke="#fff"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="8" y="25" width="32" height="17" rx="4" fill="#fef9c3" />
        <text x="24" y="37.5" textAnchor="middle" fontSize="11" fontWeight="900" fill="#14532d" fontFamily="sans-serif">
          2048
        </text>
      </>
    ),
  },
  // Thủ Đèo: the biker tent, lit, its flag, the campfire beside it
  thudeo: {
    from: "#1c1917",
    to: "#c2410c",
    art: (
      <>
        <circle cx="8" cy="9" r="1" fill="#fff" />
        <circle cx="40" cy="7" r="1" fill="#fff" />
        <circle cx="33" cy="14" r=".8" fill="#fff" />
        <path d="M3 40 H45" stroke="#fff" strokeOpacity=".35" strokeWidth="2" strokeLinecap="round" />
        <path d="M22 13 V6 L29 8.5 L22 11" fill="#ef4444" stroke="#ef4444" strokeWidth="1" strokeLinejoin="round" />
        <path d="M6 40 L22 13 L38 40 Z" fill="#0a0a0a" stroke="#fde68a" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M22 40 V27 L28 40 Z" fill="#fbbf24" />
        <path d="M40 39 C36 35 39 32 40 28 C41.5 32 45 34 40 39 Z" fill="#fb923c" />
        <path d="M40 39 C38.5 37 40 35.5 40 33.5 C41 35.5 42 37 40 39 Z" fill="#fde68a" />
      </>
    ),
  },
  // Chuyền lốp: a tyre with a lit fuse, about to burst
  tyre: {
    from: "#450a0a",
    to: "#ef4444",
    art: (
      <>
        <circle cx="21" cy="28" r="12" fill="none" stroke="#18181b" strokeWidth="8" />
        <circle cx="21" cy="28" r="12" fill="none" stroke="#3f3f46" strokeWidth="8" strokeDasharray="2.5 3" />
        <circle cx="21" cy="28" r="5" fill="#e4e4e7" />
        <circle cx="21" cy="28" r="1.8" fill="#71717a" />
        <path d="M30 19 C33 16 33 12 37 11" fill="none" stroke="#e7e5e4" strokeWidth="2" strokeLinecap="round" />
        <path d="M39 4 L40.5 8.5 L45 9 L41.5 11.5 L43 16 L39 13 L35 16 L36.5 11.5 L33 9 L37.5 8.5 Z" fill="#fde68a" />
      </>
    ),
  },
  // Song đấu: two riders on their back wheels, head to head
  duel: {
    from: "#500724",
    to: "#ec4899",
    art: (
      <>
        <path d="M3 41 H45" stroke="#fff" strokeOpacity=".45" strokeWidth="2" strokeLinecap="round" />
        <g transform="translate(-2 15) scale(.6)">{BIKE}</g>
        <g transform="translate(50 15) scale(-.6 .6)">{BIKE}</g>
        <text
          x="24"
          y="15"
          textAnchor="middle"
          fontSize="12"
          fontWeight="900"
          fontStyle="italic"
          fill="#fde68a"
          stroke="#500724"
          strokeWidth="1"
          paintOrder="stroke"
          fontFamily="sans-serif"
        >
          VS
        </text>
      </>
    ),
  },
  // Ma sói: a wolf's head, howling up at the full moon
  werewolf: {
    from: "#020617",
    to: "#4338ca",
    art: (
      <>
        <circle cx="33" cy="13" r="9" fill="#fef3c7" />
        <circle cx="30.5" cy="10.5" r="1.8" fill="#fde68a" />
        <circle cx="35.5" cy="16" r="1.3" fill="#fde68a" />
        <circle cx="7" cy="8" r="1" fill="#fff" />
        <circle cx="44" cy="30" r="1" fill="#fff" />
        <circle cx="19" cy="6" r=".8" fill="#fff" />
        <path
          d="M7 48 L10 35 C8.5 31 8.5 27.5 10.5 24.5 L9.5 16 L14 20.5 L17 16.5 L18.5 22.5 C21.5 21.5 25 19.5 28 17 L30.5 18.5 L26 23.5 L28 25 C24.5 28 21 30.5 19 34.5 L22 48 Z"
          fill="#0b1020"
          stroke="#a5b4fc"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <circle cx="15.5" cy="25" r="1.2" fill="#fde68a" />
      </>
    ),
  },
};

/** A game's icon tile (`size` px). */
export default function GameIcon({ id, size = 56, className = "" }: { id: SoloGameId | GameId; size?: number; className?: string }) {
  const g = ICONS[id];
  const grad = `game-icon-${id}`;
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className={`shrink-0 ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={g.from} />
          <stop offset="1" stopColor={g.to} />
        </linearGradient>
        <clipPath id={`${grad}-clip`}>
          <rect width="48" height="48" rx="11" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${grad}-clip)`}>
        <rect width="48" height="48" fill={`url(#${grad})`} />
        {g.art}
        <rect width="48" height="48" rx="11" fill="none" stroke="#fff" strokeOpacity=".12" strokeWidth="2" />
      </g>
    </svg>
  );
}
