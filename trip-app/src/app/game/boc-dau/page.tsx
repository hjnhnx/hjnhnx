import type { Metadata } from "next";
import MotoGame from "@/components/game/MotoGame";
import SoloGamePage from "@/components/game/SoloGamePage";
import { getCurrentUser } from "@/lib/auth";
import { motoWalletOf } from "@/lib/db/moto";

export const metadata: Metadata = { title: "Bốc Đầu" };

export default async function Page() {
  // a logged-in player's bá khí and items are in the account (a guest's on the phone)
  const user = await getCurrentUser();
  const wallet = user ? await motoWalletOf(user.id) : null;
  return (
    <SoloGamePage
      game="moto"
      play={(_, bests, guest) => <MotoGame initialBests={bests} guest={guest} initialWallet={guest ? null : wallet} />}
    />
  );
}
