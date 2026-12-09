import type { Metadata } from "next";
import PassGame from "@/components/game/PassGame";
import SoloGamePage from "@/components/game/SoloGamePage";

export const metadata: Metadata = { title: "Vượt Đèo" };

export default function Page() {
  return <SoloGamePage game="pass" play={(best, _, guest) => <PassGame initialBest={best} guest={guest} />} />;
}
