import type { Metadata } from "next";
import SoloGamePage from "@/components/game/SoloGamePage";
import ThuDeoGame from "@/components/game/ThuDeoGame";

export const metadata: Metadata = { title: "Thủ Đèo" };

export default function Page() {
  return (
    <SoloGamePage
      game="thudeo"
      play={(_best, bests, guest) => <ThuDeoGame guest={guest} bestStory={bests.man ?? 0} bestEndless={bests.votan ?? 0} />}
    />
  );
}
