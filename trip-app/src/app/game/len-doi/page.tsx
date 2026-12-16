import type { Metadata } from "next";
import LenDoiGame from "@/components/game/LenDoiGame";
import SoloGamePage from "@/components/game/SoloGamePage";

export const metadata: Metadata = { title: "Lên Đời" };

export default function Page() {
  return <SoloGamePage game="lendoi" play={(best, _bests, guest) => <LenDoiGame initialBest={best} guest={guest} />} />;
}
