"use client";

import { useState, type ReactNode } from "react";

/** Copies a profile ID/name (when it can't be opened as a link) and says so. */
export default function SocialCopyButton({
  label,
  text,
  className,
  children,
}: {
  label: string;
  text: string;
  className: string;
  children: ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Plain http (LAN testing) has no Clipboard API: fall back to a hidden textarea.
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <span className="relative">
      <button type="button" onClick={copy} aria-label={`Copy ${label}`} title={`${label}: ${text}`} className={className}>
        {children}
      </button>
      {copied && (
        <span className="absolute left-1/2 top-full z-10 mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-xs font-semibold text-bg shadow-lg">
          Đã copy {label}: {text}
        </span>
      )}
    </span>
  );
}
