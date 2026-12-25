import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import CityLoader from "@/components/city/CityLoader";
import { getCurrentUserRow } from "@/lib/auth";
import { cityLookOf, cityPlotOf, lapBoard, plotHomes, plotOwners } from "@/lib/db/city";
import { isTrue, toPublicUser } from "@/lib/db/users";
import { gameConfigured, signGameToken } from "@/lib/game-token";

export const metadata: Metadata = { title: "Ride or Die City" };

// The page itself never zooms (pinching is for the map): the game holds the screen still.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#09090c",
};

// Open to all (everyone sees whose each plot is): a member comes in as themselves (in what they picked to wear, or to pick it first); anyone else as a
// guest, a blank figure, nothing kept.
export default async function CityPage() {
  const row = await getCurrentUserRow();
  if (row && isTrue(row.isFirstLogin)) redirect("/onboarding");
  return (
    <CityLoader
      key={row?.id ?? "guest"}
      name={row?.name ?? null}
      look={row ? cityLookOf(row) : null}
      plot={row ? cityPlotOf(row) : null}
      owners={await plotOwners()}
      homes={await plotHomes()}
      board={await lapBoard()}
      me={row?.id ?? null}
      gameUrl={process.env.NEXT_PUBLIC_GAME_URL ?? null}
      token={row && gameConfigured() ? await signGameToken(toPublicUser(row)) : null}
    />
  );
}
