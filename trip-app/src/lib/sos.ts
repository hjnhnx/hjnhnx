/** SOS kinds, in the order the sheet offers them (client-safe). */
export const SOS_KINDS = {
  car: { icon: "🔧", label: "Sự cố xe" },
  crash: { icon: "🤕", label: "Ngã xe" },
  lost: { icon: "🧭", label: "Bị lạc" },
  fuel: { icon: "⛽", label: "Hết xăng" },
} as const;
export type SosKind = keyof typeof SOS_KINDS;
export const isSosKind = (v: unknown): v is SosKind => typeof v === "string" && v in SOS_KINDS;

/** An SOS stays open (listed in the SOS button) this long unless someone marks it resolved. */
export const SOS_ACTIVE_HOURS = 12;

export const mapsUrl = (lat: string | number, lng: string | number) => `https://www.google.com/maps?q=${lat},${lng}`;
export const directionsUrl = (lat: string | number, lng: string | number) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
