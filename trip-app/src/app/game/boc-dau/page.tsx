import type { Metadata } from "next";
import MotoGame from "@/components/game/MotoGame";
import SoloGamePage from "@/components/game/SoloGamePage";

export const metadata: Metadata = { title: "Bốc Đầu" };

export default function Page() {
  return <SoloGamePage game="moto" play={(_, bests, guest) => <MotoGame initialBests={bests} guest={guest} />} />;
}
