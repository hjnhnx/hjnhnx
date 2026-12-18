import type { Metadata } from "next";
import SoloRanking from "@/components/game/SoloRanking";

export const metadata: Metadata = { title: "Xếp hạng Thủ Đèo" };

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string; xe?: string }> }) {
  const q = await searchParams;
  return <SoloRanking game="thudeo" tab={q.tab} variant={q.xe} />;
}
