// The funfair's rides as things to go on: free with a funfair ticket (bought from the teddy bear by the gate, good for
// every ride as often as you like till you leave the funfair), a while on each go, and so many places (each taken
// through the game server, one rider to a place). Nobody sits nicely: each ride has its own silly way of carrying you (see
// src/components/city/rideMath.ts).

import { FAIR, FAIR_ZONES, FUNFAIR, type Box } from "./world";

export const RIDES = [
  {
    id: "wheel",
    icon: "🎡",
    name: "Vòng quay",
    how: "treo ngược dưới cabin",
    secs: 60,
    seats: 10,
    zone: 2,
  },
  {
    id: "horse",
    icon: "🎠",
    name: "Đu quay ngựa gỗ",
    how: "cưỡi ngược, quăng dây như cao bồi",
    secs: 45,
    seats: 8,
    zone: 4,
  },
  {
    id: "coaster",
    icon: "🎢",
    name: "Tàu lượn",
    how: "bám đuôi toa, bay phấp phới như lá cờ",
    secs: 34,
    seats: 3,
    zone: 6,
  },
  {
    id: "swing",
    icon: "🪂",
    name: "Đu quay dây văng",
    how: "đu tay dưới ghế, chân đạp loạn xạ",
    secs: 45,
    seats: 12,
    zone: 3,
  },
  {
    id: "drop",
    icon: "🗼",
    name: "Tháp rơi tự do",
    how: "rơi tới đâu bay khỏi ghế tới đó",
    secs: 30,
    seats: 8,
    zone: 0,
  },
  {
    id: "ship",
    icon: "🏴‍☠️",
    name: "Thuyền hải tặc",
    how: "ngồi mũi thuyền, mỗi lần vung lên là bị hất văng lên trời",
    secs: 40,
    seats: 4,
    zone: 1,
  },
  {
    id: "bumper",
    icon: "🚗",
    name: "Xe điện đụng",
    how: "trồng cây chuối trên nóc xe, hai chân chổng lên trời",
    secs: 40,
    seats: 6,
    zone: 5,
  },
] as const;
export type RideId = (typeof RIDES)[number]["id"];
export type Ride = (typeof RIDES)[number];
export const rideById = (id: string) => RIDES.find((r) => r.id === id);

/** The funfair's ticket: its price (bá khí), where it's kept on the phone while it's good. */
export const FAIR_PASS_PRICE = 10;
export const FAIR_PASS_KEY = "rod-city-fair-pass";
/** How near the teddy bear (by the gate) to buy one. */
export const MASCOT_REACH = 3.5;
/** In the funfair (inside its wall)? Out of it, the ticket's no good any more. */
export const inFunfair = (x: number, z: number) => x > FUNFAIR.x0 && x < FUNFAIR.x1 && z > FUNFAIR.z0 && z < FUNFAIR.z1;
/** Where a ticket puts you: in through the gate, up the main path, facing in. */
export const FAIR_IN = { x: FAIR.gate.x, z: FAIR.gate.z - 5, h: Math.PI };

/** How far out round a ride's plot its ticket's still offered (the bumper cars' floor fills theirs: by its edge). */
const RIDE_PAD = 1.5;
/** The ride whose plot (inside its hedge, or just by it) this is, if any. */
export function rideAt(x: number, z: number): Ride | null {
  for (const r of RIDES) {
    const b: Box = FAIR_ZONES[r.zone];
    if (x > b.x0 - RIDE_PAD && x < b.x1 + RIDE_PAD && z > b.z0 - RIDE_PAD && z < b.z1 + RIDE_PAD) return r;
  }
  return null;
}

/** Off the ride: just outside its plot's gap in the hedge, facing away from it. */
export function rideExit(r: Ride): { x: number; z: number; h: number } {
  const zn = FAIR_ZONES[r.zone];
  const { side, at } = zn.gate;
  if (side === "x0") return { x: zn.x0 - 1.5, z: at, h: -Math.PI / 2 };
  if (side === "x1") return { x: zn.x1 + 1.5, z: at, h: Math.PI / 2 };
  if (side === "z0") return { x: at, z: zn.z0 - 1.5, h: Math.PI };
  return { x: at, z: zn.z1 + 1.5, h: 0 };
}

/** A place on a ride as the game server keeps it ("wheel:3"). */
export const fairSeat = (id: RideId, k: number) => `${id}:${k}`;
/** The ride and place in a taken place's name, if it's a ride's. */
export function parseFairSeat(seat: string | null | undefined): { ride: Ride; k: number } | null {
  if (!seat) return null;
  const [id, n] = seat.split(":");
  const ride = rideById(id);
  const k = Number(n);
  return ride && Number.isInteger(k) && k >= 0 && k < ride.seats ? { ride, k } : null;
}
