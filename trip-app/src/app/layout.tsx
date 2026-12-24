import AssistantChat from "@/components/AssistantChat";
import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import BottomNav from "@/components/nav/BottomNav";
import { ENTRY_SCRIPT } from "@/lib/entry-gate";
import "./globals.css";

const font = Be_Vietnam_Pro({
  variable: "--font-app",
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Ride or Die",
  description: "Lưu lại các chuyến đi, chia tiền và khoảnh khắc cùng nhau",
  appleWebApp: { capable: true, title: "Ride or Die", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#09090c",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${font.variable} antialiased`} suppressHydrationWarning>
      <head>
        {/* (before paint: the opening gate stays hidden when it isn't wanted) */}
        <script dangerouslySetInnerHTML={{ __html: ENTRY_SCRIPT }} />
      </head>
      <body className="min-h-dvh text-ink">
        <div className="mx-auto min-h-dvh max-w-md pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:border-x md:border-line">
          {children}
        </div>
        <BottomNav />
        <AssistantChat />
      </body>
    </html>
  );
}
