"use client";

import { useState } from "react";

const selectClass =
  "block w-full min-w-0 appearance-none rounded-xl border border-line bg-surface px-3.5 py-3 text-base outline-none transition focus:border-ember focus:ring-2 focus:ring-ember/25";

/**
 * Optional month + year picker posting `name` as "YYYY-MM" (or "" when unset).
 * Two selects instead of <input type="month">, which desktop Safari/Firefox lack.
 */
export default function MonthYearField({
  label,
  name,
  defaultValue = "",
  fromYear = 2000,
  hint,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  fromYear?: number;
  hint?: string;
}) {
  const [y0, m0] = defaultValue.split("-");
  const [month, setMonth] = useState(m0 ?? "");
  const [year, setYear] = useState(y0 ?? "");
  const now = new Date();
  const years = Array.from({ length: now.getFullYear() - fromYear + 1 }, (_, i) => String(now.getFullYear() - i));
  const value = month && year ? `${year}-${month}` : "";

  return (
    <div>
      <span className="mb-1 block text-sm font-medium text-ink/85">{label}</span>
      <div className="grid grid-cols-2 gap-3">
        <Chevron>
          <select aria-label="Tháng" value={month} onChange={(e) => setMonth(e.target.value)} className={selectClass}>
            <option value="">Tháng</option>
            {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")).map((m) => (
              <option key={m} value={m}>
                Tháng {Number(m)}
              </option>
            ))}
          </select>
        </Chevron>
        <Chevron>
          <select aria-label="Năm" value={year} onChange={(e) => setYear(e.target.value)} className={selectClass}>
            <option value="">Năm</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </Chevron>
      </div>
      <input type="hidden" name={name} value={value} />
      {hint && <p className="mt-1 text-xs text-dim">{hint}</p>}
      {(month === "") !== (year === "") && <p className="mt-1 text-xs text-gold">Chọn đủ cả tháng và năm</p>}
    </div>
  );
}

function Chevron({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      {children}
      <svg
        viewBox="0 0 24 24"
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dim"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
