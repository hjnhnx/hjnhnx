"use client";

import { useState } from "react";
import { copyText } from "@/lib/clipboard";
import { showScore, SOLO_GAMES, type SoloGameId } from "@/lib/solo-games";

/**
 * Copies an invitation to a solo game (its link opens without a login) to paste to friends.
 * `score`: a challenge to beat (with the ride it was made on, for Bốc Đầu). `short`: just "Mời", for a tight spot.
 */
export default function InviteButton({
  game,
  score,
  ride,
  short = false,
  className = "",
}: {
  game: SoloGameId;
  score?: number;
  ride?: string;
  short?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const g = SOLO_GAMES[game];

  const copy = async () => {
    const url = `${location.origin}${g.url}`;
    const text = score
      ? g.timed
        ? `${g.icon} Mình vừa giải ${g.name} trong ${showScore(game, score)}, nhanh hơn được không? Chơi luôn, không cần đăng nhập: ${url}`
        : `${g.icon} Mình vừa được ${score} điểm ${g.name}${ride ? ` với ${ride}` : ""}, vượt mặt được không? Chơi luôn, không cần đăng nhập: ${url}`
      : `${g.icon} Chơi ${g.name} với mình nhé! Không cần đăng nhập, bấm là chơi: ${url}`;
    if (await copyText(text)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <span className={`relative inline-flex ${className}`}>
      <button
        type="button"
        onClick={copy}
        className="flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-ember ring-1 ring-ember/40 active:bg-ember/10"
      >
        🔗 {score ? "Thách bạn bè" : short ? "Mời" : "Mời bạn"}
      </button>
      {copied && (
        <span className="absolute bottom-full right-0 z-10 mb-1.5 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-xs font-semibold text-bg shadow-lg">
          Đã copy lời mời, dán gửi bạn bè nhé
        </span>
      )}
    </span>
  );
}
