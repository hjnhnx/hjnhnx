import type { Metadata } from "next";
import GhepXeGame from "@/components/game/GhepXeGame";
import SoloGamePage from "@/components/game/SoloGamePage";

export const metadata: Metadata = { title: "Ghép Xế" };

export default function Page() {
  return <SoloGamePage game="ghep" play={(best, _, guest) => <GhepXeGame initialBest={best} guest={guest} />} />;
}
