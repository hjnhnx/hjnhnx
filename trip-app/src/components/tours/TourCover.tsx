import { cldUrl } from "@/lib/cld-url";

/** Cover photo, or the Ride or Die logo on an ember glow when the tour has none. */
export default function TourCover({ url, className = "" }: { url: string; className?: string }) {
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={cldUrl(url, "c_fill,g_auto,w_900,h_506")} alt="" className={`aspect-video w-full object-cover ${className}`} />
    );
  }
  return (
    <div
      className={`flex aspect-video w-full items-center justify-center bg-[radial-gradient(circle_at_50%_40%,rgb(242_106_33/0.35),transparent_65%)] bg-raised ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.jpg" alt="" className="h-1/2 rounded-2xl opacity-80" />
    </div>
  );
}
