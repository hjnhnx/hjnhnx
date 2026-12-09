"use client";

import Link from "next/link";
import { useState } from "react";
import Avatar from "@/components/Avatar";
import { fold, formatMonth } from "@/lib/format";

export type MemberItem = {
  id: string;
  name: string;
  avatarUrl: string;
  role: string;
  joinedSince: string;
  founder: boolean;
  /** "Dẫn đoàn" honour badge */
  leader: boolean;
  isFirstLogin: boolean;
  /** Day of month when the birthday falls in the current month, else null. */
  birthdayDay: number | null;
};

export default function MemberList({
  month,
  members,
  currentUserId,
  isAdmin,
}: {
  month: number;
  members: MemberItem[];
  currentUserId: string;
  isAdmin: boolean;
}) {
  const [q, setQ] = useState("");
  const birthdays = members.filter((m) => m.birthdayDay !== null).sort((a, b) => a.birthdayDay! - b.birthdayDay!);
  const shown = q ? members.filter((m) => fold(m.name).includes(fold(q.trim()))) : members;

  return (
    <div className="space-y-3 p-4">
      {birthdays.length > 0 && (
        <div className="flex gap-3 rounded-2xl bg-gold/10 px-4 py-3 text-sm ring-1 ring-gold/30">
          <span className="text-xl leading-none" aria-hidden>
            🎂
          </span>
          <p className="text-ink">
            Tháng {month} có sinh nhật của{" "}
            {birthdays.map((m, i) => (
              <span key={m.id}>
                {i > 0 && ", "}
                <Link href={`/members/${m.id}`} className="font-semibold text-gold">
                  {m.name}
                </Link>{" "}
                <span className="text-dim">
                  ({String(m.birthdayDay).padStart(2, "0")}/{String(month).padStart(2, "0")})
                </span>
              </span>
            ))}
          </p>
        </div>
      )}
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
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Tìm trong ${members.length} thành viên`}
          className="block w-full rounded-xl border border-line bg-surface py-3 pl-11 pr-3.5 outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
        />
      </div>

      {shown.length === 0 ? (
        <p className="py-10 text-center text-dim">Không tìm thấy ai tên “{q}”</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
          {shown.map((m) => (
            <li key={m.id}>
              <Link href={`/members/${m.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-raised">
                <Avatar url={m.avatarUrl} size={48} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 truncate font-semibold">
                    <span className="truncate">{m.name}</span>
                    {m.birthdayDay !== null && (
                      <span className="shrink-0" title={`Sinh nhật ${m.birthdayDay}/${month}`} aria-label="Sinh nhật tháng này">
                        🎂
                      </span>
                    )}
                    {m.id === currentUserId && <span className="shrink-0 text-xs font-normal text-dim">(bạn)</span>}
                  </p>
                  <p className="flex flex-wrap gap-x-2 text-xs text-dim">
                    {m.role === "admin" && <span className="font-semibold text-ember">Admin</span>}
                    {m.leader && <span className="font-semibold text-ember">🚩 Dẫn đoàn</span>}
                    {m.founder ? (
                      <span className="font-semibold text-gold">Người sáng lập</span>
                    ) : (
                      m.joinedSince && <span>Từ {formatMonth(m.joinedSince).replace("Tháng ", "")}</span>
                    )}
                    {isAdmin && m.isFirstLogin && <span className="text-gold">Chưa đăng nhập lần đầu</span>}
                  </p>
                </div>
                <span className="text-faint">›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
