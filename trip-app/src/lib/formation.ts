/**
 * Tour formation ("đội hình"): bikes in riding order, first = dẫn đoàn (lead),
 * last = chốt đoàn (sweep). A bike is a rider (xế) and optionally a pillion (ôm).
 * Pure functions, shared by the server (save/validate) and the editor.
 */
export type Bike = { rider: string; pillion?: string };

export function parseFormation(raw: string): Bike[] {
  try {
    const v = JSON.parse(raw || "[]");
    if (!Array.isArray(v)) return [];
    return v
      .filter((b) => b && typeof b.rider === "string")
      .map((b) => (typeof b.pillion === "string" && b.pillion ? { rider: b.rider, pillion: b.pillion } : { rider: b.rider }));
  } catch {
    return [];
  }
}

/**
 * Fit a saved formation to the tour's current people: drop anyone no longer in the
 * tour (a pillion left alone keeps the bike), and add newcomers at the end, solo.
 */
export function fitFormation(saved: Bike[], people: string[]): Bike[] {
  const inTour = new Set(people);
  const seen = new Set<string>();
  const out: Bike[] = [];
  for (const b of saved) {
    const rider = inTour.has(b.rider) && !seen.has(b.rider) ? b.rider : undefined;
    if (rider) seen.add(rider);
    const pillion = b.pillion && inTour.has(b.pillion) && !seen.has(b.pillion) ? b.pillion : undefined;
    if (pillion) seen.add(pillion);
    if (rider) out.push(pillion ? { rider, pillion } : { rider });
    else if (pillion) out.push({ rider: pillion });
  }
  for (const id of people) if (!seen.has(id)) out.push({ rider: id });
  return out;
}

/** Every person exactly once, nobody outside the tour. */
export function isValidFormation(bikes: Bike[], people: string[]) {
  const all = bikes.flatMap((b) => (b.pillion ? [b.rider, b.pillion] : [b.rider]));
  return all.length === people.length && new Set(all).size === all.length && all.every((id) => people.includes(id));
}

/** Put `person` on the back seat of `targetRider`'s bike (which must be free). */
export function seatBehind(bikes: Bike[], person: string, targetRider: string): Bike[] {
  if (person === targetRider) return bikes;
  const target = bikes.find((b) => b.rider === targetRider);
  if (!target || target.pillion) return bikes;
  const next: Bike[] = [];
  for (const b of bikes) {
    if (b.rider === person) {
      // The rider leaves their bike: their pillion (if any) becomes its rider.
      if (b.pillion) next.push({ rider: b.pillion });
    } else if (b.pillion === person) {
      next.push({ rider: b.rider });
    } else {
      next.push(b);
    }
  }
  return next.map((b) => (b.rider === targetRider ? { rider: b.rider, pillion: person } : b));
}

/** The pillion gets off and rides solo, right after the bike they left. */
export function unpair(bikes: Bike[], rider: string): Bike[] {
  return bikes.flatMap((b) => (b.rider === rider && b.pillion ? [{ rider: b.rider }, { rider: b.pillion }] : [b]));
}

/** Move a bike from one position to another. */
export function moveBike(bikes: Bike[], from: number, to: number): Bike[] {
  const next = [...bikes];
  const [b] = next.splice(from, 1);
  next.splice(to, 0, b);
  return next;
}
