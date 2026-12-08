import Image from "next/image";
import Link from "next/link";
import logo from "../../../public/logo.jpg";
import DesignCredit from "@/components/DesignCredit";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="relative min-h-dvh px-5 pb-10 pt-[calc(4rem+env(safe-area-inset-top))]">
      {/* The bottom nav is hidden here, so give a way back to the tour list. */}
      <Link
        href="/"
        className="absolute left-3 top-[calc(0.75rem+env(safe-area-inset-top))] flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-dim ring-1 ring-line active:bg-raised"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round">
          <path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9.5z" />
        </svg>
        Trang chủ
      </Link>
      <Link href="/" className="mb-6 flex justify-center">
        <Image
          src={logo}
          alt="Ride or Die"
          priority
          className="h-36 w-36 rounded-3xl shadow-lg shadow-black/30"
          sizes="144px"
        />
      </Link>
      {children}
      <DesignCredit className="mt-10" />
    </main>
  );
}
