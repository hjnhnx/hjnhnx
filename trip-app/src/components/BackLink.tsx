import Link from "next/link";

export default function BackLink({ href }: { href: string }) {
  return (
    <Link href={href} aria-label="Quay lại" className="-ml-2 rounded-full p-2 active:bg-raised">
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2}>
        <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
  );
}
