// Ride or Die City: the town's layout, worked out once from a fixed seed (everyone gets the same town). Pure data, no
// drawing. Units are metres; x runs east, z south, y up. The map is a rectangle:
//
//   ┌──────────────────────────── ring road ─────────────────────────────┐
//   │               │  funfair (north of the town)   │   pine forest     │
//   │   the lake    ├────────────────────────────────┼───────────────────┤
//   │  (a road all  │  the town: 4 × 3 blocks        │   the race track  │
//   │   round it)   │  (shops, park, plaza, plots)   │   (105 × 128 m)   │
//   └──────────────────────────── ring road ─────────────────────────────┘

export const BLOCK = 36; // a block's side
export const ROAD = 10; // a road's width (two lanes)
export const STEP = BLOCK + ROAD;
export const GRID_C = 4; // the town's blocks, west to east
export const GRID_R = 3; // … north to south
/** Where block column c (row r) starts. */
export const edgeX = (c: number) => -87 + c * STEP;
export const edgeZ = (r: number) => -64 + r * STEP;
/** A road's centre line: before block column (row) n (0 and GRID: the town's edges). */
export const roadX = (n: number) => edgeX(n) - ROAD / 2;
export const roadZ = (n: number) => edgeZ(n) - ROAD / 2;
export const FLOOR_H = 3.2;

/** A small fast seeded random (mulberry32): the same town every time. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type BuildingId =
  | "club"
  | "hall"
  | "board"
  | "photo"
  | "post"
  | "arcade"
  | "clinic"
  | "fuel"
  | "garage"
  | "gear"
  | "showroom"
  | "cafe"
  | "pho"
  | "grocery"
  | "bank"
  | "police"
  | "wash"
  | "homestay"
  | "karaoke"
  | "school";

/** The 20 buildings: what they are, who stands at the door, what they say (phase 1: a greeting only). */
export const BUILDINGS: Record<BuildingId, { name: string; icon: string; npc: string; greet: string; logo?: boolean; floors?: number }> = {
  board: { name: "Bảng tin", icon: "📋", npc: "Người dán bảng tin", greet: "Tour sắp tới sẽ dán ở đây.", logo: true },
  photo: { name: "Tiệm ảnh", icon: "📸", npc: "Thợ ảnh", greet: "Khoảnh khắc của cả nhóm đều treo ở đây." },
  post: { name: "Bưu điện", icon: "📮", npc: "Bưu tá", greet: "Có thư mời tour là tôi mang tới tận nhà." },
  club: {
    name: "Clubhouse Ride or Die",
    icon: "🏍️",
    npc: "Trưởng hội",
    greet: "Chào mừng tới Ride or Die City! Đây là nhà chung của cả nhóm.",
    logo: true,
    floors: 3,
  },
  hall: {
    name: "Toà thị chính",
    icon: "🏛️",
    npc: "Thị trưởng",
    greet: "Chào mừng đến Ride or Die City! Mỗi thành viên mới được 1 lượt quay thưởng 1 ô đất ở khu dân cư, sở hữu vĩnh viễn để xây nhà.",
    floors: 3,
  },
  arcade: { name: "Khu trò chơi", icon: "🕹️", npc: "Chủ khu game", greet: "Bốc Đầu, Lên Đời… chơi gì cũng có.", logo: true },
  clinic: { name: "Trạm y tế", icon: "🏥", npc: "Y tá", greet: "Gặp sự cố trên đường thì bấm SOS nhé." },
  fuel: { name: "Cây xăng", icon: "⛽", npc: "Nhân viên cây xăng", greet: "Đổ đầy bình trước khi lên đèo!", logo: true },
  garage: { name: "Garage sửa xe", icon: "🔧", npc: "Thợ máy", greet: "Xe kêu lạ là mang qua đây.", logo: true },
  gear: { name: "Đồ bảo hộ", icon: "🪖", npc: "Chủ shop đồ bảo hộ", greet: "Mũ, áo giáp, găng: an toàn là trên hết.", logo: true },
  showroom: {
    name: "Showroom xe",
    icon: "🏪",
    npc: "Nhân viên showroom",
    greet: "Xe nào trong game cũng bày ở đây.",
    logo: true,
    floors: 2,
  },
  cafe: { name: "Cà phê", icon: "☕", npc: "Chủ quán cà phê", greet: "Ngồi làm ly cà phê rồi hẵng đi.", logo: true },
  pho: { name: "Quán phở", icon: "🍜", npc: "Cô bán phở", greet: "Phở nóng đây, ăn no rồi chạy!" },
  grocery: { name: "Tạp hoá", icon: "🛒", npc: "Chủ tạp hoá", greet: "Nước, bánh, áo mưa… đủ cả." },
  bank: { name: "Ngân hàng", icon: "🏦", npc: "Giao dịch viên", greet: "Bá khí của bạn được giữ an toàn ở đây." },
  police: { name: "Đồn công an", icon: "🚓", npc: "Chú công an", greet: "Đi đúng làn, đội mũ bảo hiểm nhé." },
  wash: { name: "Tiệm rửa xe", icon: "🧽", npc: "Thợ rửa xe", greet: "Đi đèo về bùn đất thì ghé đây." },
  homestay: { name: "Homestay", icon: "🏨", npc: "Lễ tân", greet: "Phòng sạch, có chỗ để xe." },
  karaoke: { name: "Karaoke", icon: "🎤", npc: "Chủ quán karaoke", greet: "Tối nay hát gì đây?", logo: true },
  school: { name: "Trường dạy lái", icon: "🎓", npc: "Thầy dạy lái xe", greet: "Học lái cho vững rồi hẵng ra trường đua." },
};

/** Which blocks hold the buildings (4 each, in this order), the plots (6 each), the park and the plaza. */
const SHOP_BLOCKS: [number, number][] = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
  [2, 0],
];
const PLOT_BLOCKS: [number, number][] = [
  [3, 0],
  [3, 1],
  [1, 2],
  [2, 2],
  [3, 2],
];
export const PARK: [number, number] = [2, 1];
export const PLAZA: [number, number] = [0, 2];

export type Box = { x0: number; x1: number; z0: number; z1: number };
export type Pt = { x: number; z: number };

/** The ring road round everything (its centre lines), and the areas inside it. */
export const RING = { x0: -245, x1: 212, z0: -165, z1: roadZ(GRID_R) };
/** The race track's ground: east of the town, as tall as it. */
export const TRACK_AREA: Box = { x0: edgeX(GRID_C), x1: edgeX(GRID_C) + 105, z0: edgeZ(0), z1: edgeZ(GRID_R) - ROAD };

/** The race track's grandstand: tiered seats under a roof, crowded, outside the back straight (facing it, -x). `w` along the front, `d` front to back; `rot` turns it (0: facing +z). */
export type Grandstand = { x: number; z: number; w: number; d: number; rot: number; name: string };
export const GRANDSTANDS: Grandstand[] = [{ x: 198.4, z: 12, w: 26, d: 6.4, rot: -Math.PI / 2, name: "Khán đài" }];
/** How high the grandstand's plinth lifts it. */
export const STAND_LIFT = 0.5;
/** The round podium in the infield (where the old stand was), the leaderboard on it; `h` high, and walked up onto. */
export const PODIUM = { x: (TRACK_AREA.x0 + TRACK_AREA.x1) / 2, z: 6, r: 5, h: 0.5 };
/** The leaderboard on the podium: its posts' box (nobody walks through it), the board facing +z (the start straight). */
export const BOARD = { x: PODIUM.x, z: PODIUM.z - 2.6, w: 5.2 };
export function onPodium(x: number, z: number) {
  return Math.hypot(x - PODIUM.x, z - PODIUM.z) < PODIUM.r;
}
/** The ground a grandstand stands on, as a box (turned a quarter or not). */
export function standBox(g: Grandstand): Box {
  const side = Math.abs(Math.sin(g.rot)) > 0.5;
  const hw = (side ? g.d : g.w) / 2;
  const hd = (side ? g.w : g.d) / 2;
  return { x0: g.x - hw, x1: g.x + hw, z0: g.z - hd, z1: g.z + hd };
}
/** The campsites in the forest: a tent each (its size, which way its door faces, its colour), a campfire roasting meat or a chicken by it. */
export const CAMPS = [
  { x: 112, z: -100, s: 1, rot: 0.4, colour: "#ea580c", food: "chicken" as const },
  { x: 145, z: -132, s: 1.4, rot: -0.6, colour: "#2563eb", food: "meat" as const },
  { x: 172, z: -96, s: 0.8, rot: 2.6, colour: "#16a34a", food: "chicken" as const },
  { x: 192, z: -140, s: 1.2, rot: -2.2, colour: "#ca8a04", food: "meat" as const },
];
/** How far a campfire's logs lie from it (either side, along the tent's line). */
export const LOG_OUT = 1.9;
/** How many sleep in a tent at once. */
export const TENT_CAP = 2;
/** Where each campsite's fire is: in front of the tent's door. */
export const fireOf = (c: (typeof CAMPS)[number]) => ({
  x: c.x + Math.sin(c.rot) * (3 + c.s * 1.5),
  z: c.z + Math.cos(c.rot) * (3 + c.s * 1.5),
});
/** The "forest fires are a disaster" signs: by the road at the forest's edge, and in the middle. */
export const FIRE_SIGNS = [
  { x: 125, z: -79.5, rot: 0 },
  { x: 160, z: -116, rot: 0.8 },
];

/** The funfair: north of the town; the forest: north of the track. */
export const FUNFAIR: Box = { x0: edgeX(0), x1: edgeX(GRID_C) - ROAD, z0: RING.z0 + ROAD / 2, z1: roadZ(0) - ROAD / 2 };
// (the forest runs right up to the funfair's wall: no strip of bare grass between them)
export const FOREST: Box = { x0: edgeX(GRID_C) - ROAD, x1: RING.x1 - ROAD / 2, z0: RING.z0 + ROAD / 2, z1: roadZ(0) - ROAD / 2 };
/** The hot-air balloon's pad on the grass south-east of the lake (its basket in the middle), the clear ground round it. */
export const BALLOON = { x: -125, z: 48, r: 6 };
/** The observation tower north-east of the lake: its foot's middle and width, its deck's height (where one stands). */
export const TOWER = { x: -108, z: -138, w: 6, deck: 36 };
/** The lake: its water (an ellipse), the road round it (its centre line, an ellipse too), west of the town. */
export const LAKE = { x: -170, z: -48, rx: 38, rz: 62, road: { off: 12, w: 8 } };
/** How far out the lake's shore reaches at angle a, as a share of (rx, rz): wavy, so it looks like a real lake, not an oval. */
export const lakeK = (a: number) => 1 + 0.14 * Math.sin(2 * a + 0.8) + 0.08 * Math.sin(3 * a + 2.1) + 0.05 * Math.sin(5 * a + 0.4);
/** A point at angle a round the lake, `out` m past its shore (0: the water's edge; road.off: the road's middle). */
export const lakeAt = (a: number, out = 0): Pt => ({
  x: LAKE.x + Math.cos(a) * (LAKE.rx * lakeK(a) + out),
  z: LAKE.z + Math.sin(a) * (LAKE.rz * lakeK(a) + out),
});
/** The islands out at sea (to look at): the two named ones fly the flag. */
export const ISLANDS = [
  { x: -40, z: RING.z0 - ROAD / 2 - 90, s: 14, name: "HOÀNG SA" },
  { x: 120, z: RING.z0 - ROAD / 2 - 112, s: 22, name: "TRƯỜNG SA" },
  { x: RING.x1 + ROAD / 2 + 110, z: -40, s: 18, name: "" },
];

/** The edge of the map (the ring road and a verge): nobody walks past it. */
export const BOUNDS: Box = {
  x0: RING.x0 - ROAD / 2 - 6,
  x1: RING.x1 + ROAD / 2 + 6,
  z0: RING.z0 - ROAD / 2 - 6,
  z1: RING.z1 + ROAD / 2 + 6,
};

/** The straight roads, as boxes: the town's grid, the ring road, the roads out to the track and the lake. */
export const ROADS: Box[] = (() => {
  const h = (z: number, x0: number, x1: number): Box => ({ x0, x1, z0: z - ROAD / 2, z1: z + ROAD / 2 });
  const v = (x: number, z0: number, z1: number): Box => ({ x0: x - ROAD / 2, x1: x + ROAD / 2, z0, z1 });
  const out: Box[] = [];
  const north = roadZ(0);
  const south = roadZ(GRID_R);
  for (let n = 0; n <= GRID_C; n++) out.push(v(roadX(n), north - ROAD / 2, south + ROAD / 2));
  for (let n = 1; n < GRID_R; n++) out.push(h(roadZ(n), roadX(0) - ROAD / 2, roadX(GRID_C) + ROAD / 2));
  // the town's north road, on east past the track to the ring; the south one is the ring's south side
  out.push(h(north, roadX(0) - ROAD / 2, RING.x1 + ROAD / 2));
  out.push(h(RING.z0, RING.x0 - ROAD / 2, RING.x1 + ROAD / 2));
  out.push(h(south, RING.x0 - ROAD / 2, RING.x1 + ROAD / 2));
  out.push(v(RING.x0, RING.z0 - ROAD / 2, south + ROAD / 2));
  out.push(v(RING.x1, RING.z0 - ROAD / 2, south + ROAD / 2));
  // the lake's road out to the town
  out.push(h(LAKE.z, lakeAt(0, LAKE.road.off).x, roadX(0)));
  return out;
})();

/** Whether a spot is on the road round the lake (or within `pad` m of its edges). */
export function onLakeRoad(x: number, z: number, pad = 0) {
  const a = Math.atan2((z - LAKE.z) * LAKE.rx, (x - LAKE.x) * LAKE.rz);
  const d = Math.hypot(x - LAKE.x, z - LAKE.z);
  const inner = lakeAt(a, LAKE.road.off - LAKE.road.w / 2 - pad);
  const outer = lakeAt(a, LAKE.road.off + LAKE.road.w / 2 + pad);
  return d > Math.hypot(inner.x - LAKE.x, inner.z - LAKE.z) && d < Math.hypot(outer.x - LAKE.x, outer.z - LAKE.z);
}

/** A rounded corner where two roads meet with grass in the corner: the corner's point, which way the grass lies (sx, sz). */
export type Fillet = { x: number; z: number; sx: 1 | -1; sz: 1 | -1 };
export const FILLET_R = 4;
/** Every such corner out of town (in town the blocks' own corners are rounded). */
export const FILLETS: Fillet[] = (() => {
  const out: Fillet[] = [];
  const horiz = ROADS.filter((r) => r.x1 - r.x0 > r.z1 - r.z0);
  const vert = ROADS.filter((r) => r.x1 - r.x0 <= r.z1 - r.z0);
  const inRoad = (x: number, z: number) => ROADS.some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
  const inTown = (x: number, z: number) =>
    x > roadX(0) - ROAD / 2 && x < roadX(GRID_C) + ROAD / 2 && z > roadZ(0) - ROAD / 2 && z < roadZ(GRID_R) + ROAD / 2;
  for (const h of horiz)
    for (const v of vert) {
      const x0 = Math.max(h.x0, v.x0);
      const x1 = Math.min(h.x1, v.x1);
      const z0 = Math.max(h.z0, v.z0);
      const z1 = Math.min(h.z1, v.z1);
      if (x0 >= x1 || z0 >= z1) continue;
      for (const [cx, sx] of [
        [x0, -1],
        [x1, 1],
      ] as const)
        for (const [cz, sz] of [
          [z0, -1],
          [z1, 1],
        ] as const) {
          const px = cx + sx * 1.5;
          const pz = cz + sz * 1.5;
          // (a corner both roads run on past, with grass in it)
          const along = inRoad(cx + sx * 1.5, cz - sz * 1) && inRoad(cx - sx * 1, cz + sz * 1.5);
          if (along && !inRoad(px, pz) && !inTown(px, pz)) out.push({ x: cx, z: cz, sx, sz });
        }
    }
  return out;
})();

/** The outer corners where two roads end at each other (an L, neither running on past): rounded off, grass put back in. */
export const CORNERS: Fillet[] = (() => {
  const out: Fillet[] = [];
  const horiz = ROADS.filter((r) => r.x1 - r.x0 > r.z1 - r.z0);
  const vert = ROADS.filter((r) => r.x1 - r.x0 <= r.z1 - r.z0);
  const inRoad = (x: number, z: number) => ROADS.some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
  for (const h of horiz)
    for (const v of vert) {
      const x0 = Math.max(h.x0, v.x0);
      const x1 = Math.min(h.x1, v.x1);
      const z0 = Math.max(h.z0, v.z0);
      const z1 = Math.min(h.z1, v.z1);
      if (x0 >= x1 || z0 >= z1) continue;
      for (const [cx, sx] of [
        [x0, -1],
        [x1, 1],
      ] as const)
        for (const [cz, sz] of [
          [z0, -1],
          [z1, 1],
        ] as const) {
          // (nothing goes on past it either way: the road turns the corner here)
          const onX = inRoad(cx + sx * 1.5, cz - sz * 1);
          const onZ = inRoad(cx - sx * 1, cz + sz * 1.5);
          if (!onX && !onZ && !inRoad(cx + sx * 1.5, cz + sz * 1.5)) out.push({ x: cx, z: cz, sx, sz });
        }
    }
  return out;
})();

/**
 * The two rounded corners where the road out of town meets the lake's road. That road's edge there is curved and slanted,
 * not square to it: each arc is fitted to both edges (tangent to the straight road's edge and to the lake road's edge,
 * taken as straight over the few metres of the corner). P: the corner; T1: where the arc meets the straight road's edge,
 * T2: the lake road's; C: the arc's middle.
 */
export const LAKE_FILLETS = (() => {
  const R = FILLET_R;
  const out = LAKE.road.off + LAKE.road.w / 2;
  // the lake road's outer edge, at a given z (near the junction)
  const edgeAt = (z: number) => {
    let best = lakeAt(0, out);
    for (let k = -60; k <= 60; k++) {
      const p = lakeAt(k * 0.004, out);
      if (Math.abs(p.z - z) < Math.abs(best.z - z)) best = p;
    }
    return best;
  };
  return ([-1, 1] as const).map((sz) => {
    const zc = LAKE.z + sz * (ROAD / 2);
    const P = { x: edgeAt(zc).x, z: zc };
    const Q = edgeAt(zc + sz * 8);
    const vl = Math.hypot(Q.x - P.x, Q.z - P.z);
    const v = { x: (Q.x - P.x) / vl, z: (Q.z - P.z) / vl }; // along the lake road's edge, away from the junction
    const u = { x: 1, z: 0 }; // along the straight road's edge, out towards the town
    const theta = Math.acos(u.x * v.x + u.z * v.z);
    const t = R / Math.tan(theta / 2);
    const bl = Math.hypot(u.x + v.x, u.z + v.z);
    const b = { x: (u.x + v.x) / bl, z: (u.z + v.z) / bl };
    const C = { x: P.x + (b.x * R) / Math.sin(theta / 2), z: P.z + (b.z * R) / Math.sin(theta / 2) };
    const T1 = { x: P.x + u.x * t, z: P.z + u.z * t };
    const T2 = { x: P.x + v.x * t, z: P.z + v.z * t };
    return { P, T1, T2, C, R, sz };
  });
})();
/** The lake road's outer kerb is left open between the two arcs' ends on it (as an angle either side of east). */
export const LAKE_JOIN_GAP = Math.max(
  ...LAKE_FILLETS.map((f) => Math.abs(Math.atan2((f.T2.z - LAKE.z) * LAKE.rx, (f.T2.x - LAKE.x) * LAKE.rz))),
);

/** A point on an ellipse round (cx, cz), at angle a. */
export const onEllipse = (cx: number, cz: number, rx: number, rz: number, a: number): Pt => ({
  x: cx + Math.cos(a) * rx,
  z: cz + Math.sin(a) * rz,
});

export type Building = {
  id: BuildingId;
  /** The footprint's centre, its size (w along x, d along z), its floors. */
  x: number;
  z: number;
  w: number;
  d: number;
  floors: number;
  /** Which way its door faces: −1 (towards −z) or 1 (+z). */
  face: 1 | -1;
  wall: string;
  roof: string;
  gable: boolean;
};
/** A plot block's pavement left clear round the plots (m), and a plot's depth. */
const PLOT_EDGE = 2.5;
const PLOT_D = 13;

export type Plot = { n: number; x: number; z: number; w: number; d: number; face: 1 | -1 };

const WALLS = ["#e7d8c9", "#f1e3a6", "#c8d6e5", "#e8c4b8", "#d9e4c8", "#f0d9b5", "#cfc7e8", "#e2e2e2", "#b8d8d0", "#f2c6a0"];
const ROOFS = ["#7f1d1d", "#374151", "#1e3a5f", "#5b3a29", "#3f3f46", "#14532d"];

/* --------------------------------------------------------------------- the funfair --------------------------------------------------------------------- */

const FX = (FUNFAIR.x0 + FUNFAIR.x1) / 2;
const FZ = (FUNFAIR.z0 + FUNFAIR.z1) / 2;
/** The funfair's rides and stalls: where they stand. */
export const FAIR = {
  wheel: { x: FX - 50, z: FZ - 21, r: 13 },
  carousel: { x: FX + 16, z: FZ + 17, r: 6 },
  coaster: { x: FX + 55, z: FZ - 4 },
  swing: { x: FX - 18, z: FZ - 24, r: 6 },
  drop: { x: FUNFAIR.x0 + 9, z: FUNFAIR.z1 - 24, h: 44 },
  ship: { x: FX - 30, z: FZ + 15 },
  bumper: { x: FX + 16, z: FZ - 31, w: 22, d: 12 },
  /** the mascot (a teddy bear suit) by the gate */
  mascot: { x: FX - 4, z: FUNFAIR.z1 - 1.2 },
  gate: { x: FX, z: FUNFAIR.z1 - 2 },
  stalls: [-34, -22, 22, 34].map((dx, i) => ({ x: FX + dx, z: FUNFAIR.z1 - 12, colour: ["#ef4444", "#3b82f6", "#22c55e", "#eab308"][i] })),
};
/**
 * The funfair's ground laid out: stone-paved paths (the main one from the gate up the middle, one across, a branch to each
 * ride), and each ride on its own plot of grass inside a low hedge, a gap in it where its path comes in.
 */
type Side = "x0" | "x1" | "z0" | "z1";
// (each branch runs a metre into the path it leaves and a little into its ride's plot: no gaps at the joins)
export const FAIR_PATHS: Box[] = [
  { x0: FX - 2, x1: FX + 2, z0: FZ - 35, z1: FUNFAIR.z1 }, // the main one, from the gate
  { x0: FX - 80, x1: FX + 28.6, z0: FZ - 3, z1: FZ + 1 }, // across
  { x0: FX - 80, x1: FX - 76, z0: FZ, z1: FZ + 13.6 }, // to the drop tower
  { x0: FX - 32, x1: FX - 28, z0: FZ, z1: FZ + 8.6 }, // the pirate ship
  { x0: FX - 52, x1: FX - 48, z0: FZ - 16.6, z1: FZ - 2 }, // the wheel
  { x0: FX - 9.6, x1: FX - 1, z0: FZ - 26, z1: FZ - 22 }, // the swing ride
  { x0: FX + 1, x1: FX + 8.6, z0: FZ + 15, z1: FZ + 19 }, // the carousel
  { x0: FX + 1, x1: FX + 5.6, z0: FZ - 33, z1: FZ - 29 }, // the bumper cars
];
export const FAIR_ZONES: (Box & { gate: { side: Side; at: number } })[] = [
  { x0: FX - 84, x1: FX - 72, z0: FZ + 13, z1: FZ + 25, gate: { side: "z0", at: FX - 78 } }, // the drop tower
  { x0: FX - 40, x1: FX - 20, z0: FZ + 8, z1: FZ + 22, gate: { side: "z0", at: FX - 30 } }, // the pirate ship
  { x0: FX - 67, x1: FX - 33, z0: FZ - 26, z1: FZ - 16, gate: { side: "z1", at: FX - 50 } }, // the wheel
  { x0: FX - 27, x1: FX - 9, z0: FZ - 33, z1: FZ - 15, gate: { side: "x1", at: FZ - 24 } }, // the swing ride
  { x0: FX + 8, x1: FX + 24, z0: FZ + 9, z1: FZ + 25, gate: { side: "x0", at: FZ + 17 } }, // the carousel
  { x0: FX + 5, x1: FX + 28, z0: FZ - 38, z1: FZ - 24, gate: { side: "x0", at: FZ - 31 } }, // the bumper cars
  { x0: FX + 28, x1: FX + 83, z0: FZ - 23, z1: FZ + 15, gate: { side: "x0", at: FZ - 1 } }, // the coaster
];
/** Flower beds on the funfair's spare ground (raised, a stone kerb, no way in): centre, size, round or not. */
export const FLOWER_BEDS: { x: number; z: number; w: number; d: number; round?: boolean }[] = [
  { x: 54, z: -91, w: 20, d: 11 },
  { x: 74, z: -85, w: 12, d: 7 },
  { x: 77, z: -96, w: 9, d: 9, round: true },
  { x: -56, z: -106, w: 16, d: 9 },
  { x: -78, z: -137, w: 9, d: 13 },
  { x: -58, z: -153, w: 18, d: 7 },
  { x: -36, z: -153, w: 12, d: 7 },
  { x: -11, z: -103, w: 10, d: 8 },
  { x: 15, z: -112.6, w: 16, d: 3.6 },
  { x: 16, z: -131, w: 18, d: 11 },
  { x: 45, z: -150, w: 18, d: 10 },
  { x: 70, z: -151, w: 18, d: 10 },
  { x: -56, z: -88, w: 14, d: 7 }, // (the empty paving between the drop tower, that bed and the red stall)
];

/** A zone's hedge, as boxes: its four sides, the gate's side in two pieces (a 3 m gap). */
export function hedgesOf(z: (typeof FAIR_ZONES)[number]): Box[] {
  const t = 0.5;
  const gap = 1.6;
  const { x0, x1, z0, z1 } = z;
  const sides: Record<Side, Box> = {
    x0: { x0, x1: x0 + t, z0, z1 },
    x1: { x0: x1 - t, x1, z0, z1 },
    z0: { x0, x1, z0, z1: z0 + t },
    z1: { x0, x1, z0: z1 - t, z1 },
  };
  const out: Box[] = [];
  for (const k of Object.keys(sides) as Side[]) {
    const b = sides[k];
    if (k !== z.gate.side) out.push(b);
    else if (k === "x0" || k === "x1") out.push({ ...b, z1: z.gate.at - gap }, { ...b, z0: z.gate.at + gap });
    else out.push({ ...b, x1: z.gate.at - gap }, { ...b, x0: z.gate.at + gap });
  }
  return out;
}

/** The funfair's waist-high wall: round its ground, a gap at the gate (7 m either side of it). Each piece a thin box. */
export const FAIR_WALLS: Box[] = (() => {
  const t = 0.3;
  const { x0, x1, z0, z1 } = FUNFAIR;
  const gate = (x0 + x1) / 2;
  return [
    { x0, x1, z0: z0, z1: z0 + t },
    { x0, x1: x0 + t, z0, z1 },
    { x0: x1 - t, x1, z0, z1 },
    { x0, x1: gate - 7, z0: z1 - t, z1 },
    { x0: gate + 7, x1, z0: z1 - t, z1 },
  ];
})();

/** The roller coaster's rail: a loop round its spot, rising and falling (y: height above the ground; 2 m at its lowest, never in it). */
export const COASTER: { x: number; z: number; y: number }[] = (() => {
  const out: { x: number; z: number; y: number }[] = [];
  const n = 160;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    // a lopsided figure: wider one way, a dip and two humps
    const rx = 24 + 4 * Math.sin(2 * a);
    const rz = 14 + 3 * Math.cos(3 * a);
    out.push({
      x: FAIR.coaster.x + Math.cos(a) * rx,
      z: FAIR.coaster.z + Math.sin(a) * rz,
      y: 7.5 + 4 * Math.sin(2 * a + 0.6) + 1.5 * Math.sin(5 * a),
    });
  }
  return out;
})();

function build() {
  const r = rng(20261224);
  const ids = Object.keys(BUILDINGS) as BuildingId[];
  const buildings: Building[] = [];
  SHOP_BLOCKS.forEach(([c, row], bi) => {
    for (let k = 0; k < 4; k++) {
      const id = ids[bi * 4 + k];
      const lot = BLOCK / 2;
      const i = k % 2;
      const j = Math.floor(k / 2);
      const w = 11 + Math.round(r() * 3);
      const d = 10 + Math.round(r() * 3);
      const face: 1 | -1 = j === 0 ? -1 : 1;
      // (the lot's middle, the building pushed towards the street it faces: a pavement in front of it)
      const x = edgeX(c) + i * lot + lot / 2;
      const z = edgeZ(row) + j * lot + lot / 2 + face * -0.5;
      const b: Building = {
        id,
        x,
        z,
        w,
        d,
        floors: BUILDINGS[id].floors ?? 1 + Math.floor(r() * 3),
        face,
        wall: WALLS[Math.floor(r() * WALLS.length)],
        roof: ROOFS[Math.floor(r() * ROOFS.length)],
        gable: r() < 0.45,
      };
      // the filling station: not a house but a small shop at the back of its lot (the canopy and pumps in front of it,
      // between it and the street: see fuelLayout)
      if (id === "fuel")
        Object.assign(b, { w: 8, d: 4.2, floors: 1, gable: false, wall: "#f8fafc", roof: "#b91c1c", z: z + 0.5 * face - face * 5 });
      // the phở shop: two floors, a flat roof (set after the draws, so every other building keeps its looks)
      if (id === "pho") Object.assign(b, { floors: 2, gable: false });
      buildings.push(b);
    }
  });

  const plots: Plot[] = [];
  PLOT_BLOCKS.forEach(([c, row]) => {
    // 6 the same: 3 along the north side (facing it), 3 along the south (facing that), inside the pavement round the
    // block (PLOT_EDGE m of it left clear), a metre between neighbours, a lawn strip between the rows
    const across = (BLOCK - 2 * PLOT_EDGE - 2) / 3;
    for (const [z, face] of [
      [edgeZ(row) + PLOT_EDGE + PLOT_D / 2, -1],
      [edgeZ(row) + BLOCK - PLOT_EDGE - PLOT_D / 2, 1],
    ] as const)
      for (let k = 0; k < 3; k++)
        plots.push({ n: plots.length + 1, x: edgeX(c) + PLOT_EDGE + across / 2 + k * (across + 1), z, w: across, d: PLOT_D, face });
  });

  // trees along the pavements (not in front of doors), in the park, round the track, round the lake, the forest;
  // street lamps at the blocks' corners, round the lake, along the ring road
  const trees: Pt[] = [];
  const lamps: Pt[] = [];
  for (let c = 0; c < GRID_C; c++)
    for (let row = 0; row < GRID_R; row++) {
      const x0 = edgeX(c);
      const z0 = edgeZ(row);
      lamps.push(
        { x: x0 + 1, z: z0 + 1 },
        { x: x0 + BLOCK - 1, z: z0 + BLOCK - 1 },
        { x: x0 + BLOCK - 1, z: z0 + 1 },
        { x: x0 + 1, z: z0 + BLOCK - 1 },
      );
      const shops = SHOP_BLOCKS.some(([a, b]) => a === c && b === row);
      // the east and west pavements: trees (shops face north and south, so those sides are clear)
      for (let t = 6; t < BLOCK - 4; t += 7) {
        if (r() < 0.8) trees.push({ x: x0 + 1, z: z0 + t });
        if (r() < 0.8) trees.push({ x: x0 + BLOCK - 1, z: z0 + t });
      }
      // (the plots' signs face north and south: those pavements clear too; the dice still rolled, so the rest of the
      // town's trees stay where they were)
      const plots = PLOT_BLOCKS.some(([a, b]) => a === c && b === row);
      if (!shops && !(c === PLAZA[0] && row === PLAZA[1]))
        for (let t = 8; t < BLOCK - 6; t += 9) {
          if (r() < 0.5 && !plots) trees.push({ x: x0 + t, z: z0 + 1 });
          if (r() < 0.5 && !plots) trees.push({ x: x0 + t, z: z0 + BLOCK - 1 });
        }
    }
  // the park: a ring of trees round a lawn
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2;
    trees.push({ x: edgeX(PARK[0]) + BLOCK / 2 + Math.cos(a) * 12, z: edgeZ(PARK[1]) + BLOCK / 2 + Math.sin(a) * 12 });
  }
  // round the track's ground
  for (let t = 4; t < TRACK_AREA.x1 - TRACK_AREA.x0; t += 8) {
    trees.push({ x: TRACK_AREA.x0 + t, z: TRACK_AREA.z0 + 1.5 });
    // (none in the gateway: the gate stands in the middle of the south side)
    if (Math.abs(t - (TRACK_AREA.x1 - TRACK_AREA.x0) / 2) > 9) trees.push({ x: TRACK_AREA.x0 + t, z: TRACK_AREA.z1 - 1.5 });
  }
  // the lake: lamps just inside its road, a few trees, far thinner than the forest (none where the road out joins)
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2 + 0.07;
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.16) continue;
    // (no lamp in the way to the pier)
    const gate = pierGeometry().gate;
    if (k % 2 && Math.abs(Math.atan2(Math.sin(a - gate), Math.cos(a - gate))) > 0.12)
      lamps.push(lakeAt(a, LAKE.road.off - LAKE.road.w / 2 - 1.2));
    else if (k % 4 === 0) trees.push(lakeAt(a, 3));
    if (r() < 0.4) trees.push(lakeAt(a + 0.05, LAKE.road.off + LAKE.road.w / 2 + 4 + r() * 6));
  }
  // the lake's land, all of it (not just by the water): trees scattered over the grass, off the roads
  {
    const zone = { x0: RING.x0 + ROAD / 2 + 3, x1: roadX(0) - ROAD / 2 - 3, z0: RING.z0 + ROAD / 2 + 3, z1: RING.z1 - ROAD / 2 - 3 };
    for (let k = 0; k < 220 && trees.length < 2000; k++) {
      const x = zone.x0 + r() * (zone.x1 - zone.x0);
      const z = zone.z0 + r() * (zone.z1 - zone.z0);
      // (outside the lake's road, with room; not on the road out to the town)
      const a = Math.atan2((z - LAKE.z) * LAKE.rx, (x - LAKE.x) * LAKE.rz);
      const edge = lakeAt(a, LAKE.road.off + LAKE.road.w / 2 + 3);
      if (Math.hypot(x - LAKE.x, z - LAKE.z) < Math.hypot(edge.x - LAKE.x, edge.z - LAKE.z)) continue;
      if (Math.abs(z - LAKE.z) < ROAD / 2 + 3 && x > LAKE.x) continue;
      // (clear round the balloon's pad and the tower; the dice still rolled, so every other tree stays where it was)
      if (Math.hypot(x - BALLOON.x, z - BALLOON.z) < BALLOON.r + 5 || Math.hypot(x - TOWER.x, z - TOWER.z) < TOWER.w + 5) continue;
      trees.push({ x, z });
    }
  }
  // the forest: thick, scattered (clear round the campsites and the signs)
  for (let k = 0; k < 160; k++) {
    const x = FOREST.x0 + 4 + r() * (FOREST.x1 - FOREST.x0 - 8);
    const z = FOREST.z0 + 4 + r() * (FOREST.z1 - FOREST.z0 - 8);
    if (CAMPS.some((c) => Math.hypot(x - c.x, z - c.z) < 9 * c.s + 4)) continue;
    if (FIRE_SIGNS.some((f) => Math.hypot(x - f.x, z - f.z) < 3)) continue;
    trees.push({ x, z });
  }
  // round the funfair's edge
  for (let t = 4; t < FUNFAIR.x1 - FUNFAIR.x0; t += 9)
    if (Math.abs(FUNFAIR.x0 + t - FAIR.gate.x) > 8) trees.push({ x: FUNFAIR.x0 + t, z: FUNFAIR.z1 - 1.5 });
  // lamps along the ring road (inside it), every 30 m
  for (let x = RING.x0 + 20; x < RING.x1 - 10; x += 30) lamps.push({ x, z: RING.z0 + ROAD / 2 + 1.2 });
  for (let z = RING.z0 + 20; z < RING.z1 - 10; z += 30) lamps.push({ x: RING.x0 + ROAD / 2 + 1.2, z }, { x: RING.x1 - ROAD / 2 - 1.2, z });

  // the lit crossroads (see LIGHTS): no street lamps at its corners (the traffic lights stand there), no trees near it
  // to hide the lights
  {
    const lx = roadX(2);
    const lz = roadZ(1);
    // (the corner lamps there: moved 2.5 m along the kerb, away from the crossing: clear of the lights, still at the corner)
    for (const l of lamps) if (Math.hypot(l.x - lx, l.z - lz) < 9.5) l.x += Math.sign(l.x - lx) * 2.5;
    for (let i = trees.length - 1; i >= 0; i--) if (Math.hypot(trees[i].x - lx, trees[i].z - lz) < 13) trees.splice(i, 1);
  }
  // none by the filling station either (its forecourt and canopy reach well past the kiosk: 9 m round it)
  {
    const fs = buildings.find((b) => b.id === "fuel")!;
    const m = 9;
    for (let i = trees.length - 1; i >= 0; i--) {
      const t = trees[i];
      if (Math.abs(t.x - fs.x) < fs.w / 2 + m && Math.abs(t.z - fs.z) < fs.d / 2 + m) trees.splice(i, 1);
    }
    // and no street lamp in front of it: its own lights light the road
    for (let i = lamps.length - 1; i >= 0; i--) {
      const l = lamps[i];
      if (Math.abs(l.x - fs.x) < fs.w / 2 + m && Math.abs(l.z - fs.z) < fs.d / 2 + m + 4) lamps.splice(i, 1);
    }
  }

  // the walls nobody walks through: the buildings, the filling station's pillars and pump islands, the funfair's rides
  const walls: Box[] = buildings.map((b) => ({ x0: b.x - b.w / 2, x1: b.x + b.w / 2, z0: b.z - b.d / 2, z1: b.z + b.d / 2 }));
  const fuel = buildings.find((b) => b.id === "fuel")!;
  const f = fuelLayout(fuel);
  for (const p of f.pillars) walls.push({ x0: p.x - 0.25, x1: p.x + 0.25, z0: p.z - 0.25, z1: p.z + 0.25 });
  for (const p of f.islands) walls.push({ x0: p.x - 0.5, x1: p.x + 0.5, z0: p.z - 1.6, z1: p.z + 1.6 });
  const W = FAIR.wheel;
  walls.push({ x0: W.x - 3, x1: W.x + 3, z0: W.z - 2.2, z1: W.z + 2.2 });
  const C = FAIR.carousel;
  walls.push({ x0: C.x - C.r * 0.8, x1: C.x + C.r * 0.8, z0: C.z - C.r * 0.8, z1: C.z + C.r * 0.8 });
  for (const s of FAIR.stalls) walls.push({ x0: s.x - 2, x1: s.x + 2, z0: s.z - 1.5, z1: s.z + 1.5 });
  walls.push(...FAIR_WALLS);
  walls.push(...GRANDSTANDS.map(standBox));
  walls.push({ x0: BOARD.x - BOARD.w / 2, x1: BOARD.x + BOARD.w / 2, z0: BOARD.z - 0.3, z1: BOARD.z + 0.3 });
  for (const zone of FAIR_ZONES) walls.push(...hedgesOf(zone));
  for (const f of FLOWER_BEDS) walls.push({ x0: f.x - f.w / 2, x1: f.x + f.w / 2, z0: f.z - f.d / 2, z1: f.z + f.d / 2 });
  // the plaza's plinth (an octagon 3 m out at its foot: a box just inside its corners)
  {
    const px = edgeX(PLAZA[0]) + BLOCK / 2;
    const pz = edgeZ(PLAZA[1]) + BLOCK / 2;
    walls.push({ x0: px - 2.8, x1: px + 2.8, z0: pz - 2.8, z1: pz + 2.8 });
  }
  // the balloon's basket on its pad, the tower's foot
  walls.push({ x0: BALLOON.x - 0.9, x1: BALLOON.x + 0.9, z0: BALLOON.z - 0.9, z1: BALLOON.z + 0.9 });
  walls.push({ x0: TOWER.x - TOWER.w / 2, x1: TOWER.x + TOWER.w / 2, z0: TOWER.z - TOWER.w / 2, z1: TOWER.z + TOWER.w / 2 });
  // the tents (a box round each, turned or not: near enough)
  for (const c of CAMPS) {
    const h = 1.9 * c.s;
    walls.push({ x0: c.x - h, x1: c.x + h, z0: c.z - h, z1: c.z + h });
  }
  const sw = FAIR.swing;
  walls.push({ x0: sw.x - 1.2, x1: sw.x + 1.2, z0: sw.z - 1.2, z1: sw.z + 1.2 });
  const dr = FAIR.drop;
  walls.push({ x0: dr.x - 2.4, x1: dr.x + 2.4, z0: dr.z - 2.4, z1: dr.z + 2.4 });
  const sh = FAIR.ship;
  walls.push({ x0: sh.x - 6, x1: sh.x + 6, z0: sh.z - 2.6, z1: sh.z + 2.6 });
  const bu = FAIR.bumper;
  walls.push({ x0: bu.x - bu.w / 2, x1: bu.x + bu.w / 2, z0: bu.z - bu.d / 2, z1: bu.z + bu.d / 2 });
  return { buildings, plots, trees, lamps, walls };
}

/**
 * The filling station's forecourt, in front of its shop (`b`, facing the street): the canopy's middle and size (w along
 * x, d along z), its four pillars, the two pump islands (each along the way cars drive in), the price sign by the street.
 */
export function fuelLayout(b: Building) {
  const front = b.z + b.face * (b.d / 2);
  const canopy = { x: b.x, z: front + b.face * 4.6, w: 10, d: 7, h: 4.8 };
  const pillars = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => ({ x: b.x + sx * 4.2, z: canopy.z + sz * 2.8 })));
  const islands = [-1, 1].map((sx) => ({ x: b.x + sx * 2.4, z: canopy.z }));
  const sign = { x: b.x + 6.6, z: front + b.face * 8.2 };
  return { canopy, pillars, islands, sign };
}

export const WORLD = build();

/** How far round a building or plot (m) a tap on the map still picks it. */
const TAP_SLACK = 1;
/**
 * The lane in front of a building's or plot's door: out from the middle of its front (the way it faces) to the first road,
 * then a quarter of that road in from its near edge (the lane on the door's side); facing the door. Null with no road in front.
 */
function laneBefore(c: { x: number; z: number; d: number; face: 1 | -1 }) {
  const front = c.z + c.face * (c.d / 2);
  for (let s = 0; s <= 40; s += 0.5) {
    const z = front + c.face * s;
    const r = ROADS.find((r) => c.x >= r.x0 && c.x <= r.x1 && z >= r.z0 && z <= r.z1);
    if (r) return { x: c.x, z: (c.face > 0 ? r.z0 : r.z1) + c.face * (ROAD / 4), h: c.face > 0 ? Math.PI : 0 };
  }
  return null;
}

/** Where a building's door is (on its facing side), and where its keeper stands (beside the door, a step out). */
export function doorOf(b: Building) {
  const z = b.z + b.face * (b.d / 2);
  return { x: b.x, z, keeper: { x: b.x + 2.2, z: z + b.face * 1.4 } };
}

/** Every bench (to sit on): where it stands, which way it faces (radians about y: its front is +z turned by it), its ground's height. */
export type Bench = { x: number; z: number; rot: number; y: number };
export const BENCHES: Bench[] = (() => {
  const out: Bench[] = [];
  // the plaza's eight, round the monument, facing it; the park's four, round the pond, facing it
  const ring = (c: [number, number], r: number, spin: number, y: number, n = 4) => {
    const cx = edgeX(c[0]) + BLOCK / 2;
    const cz = edgeZ(c[1]) + BLOCK / 2;
    for (let k = 0; k < n; k++) {
      const a = (k * Math.PI * 2) / n + spin;
      out.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, rot: -a - Math.PI / 2, y });
    }
  };
  ring(PLAZA, 9.5, 0, 0.17, 8);
  ring(PARK, 9, 0.8, 0.18);
  // on the beach, looking out to sea and the islands: four along the north, two along the east
  for (const x of [-55, -25, 95, 140]) out.push({ x, z: RING.z0 - ROAD / 2 - 3.2, rot: Math.PI, y: 0.02 });
  for (const z of [-60, -20]) out.push({ x: RING.x1 + ROAD / 2 + 3.2, z, rot: Math.PI / 2, y: 0.02 });
  // by the lake, facing the water
  for (const t of [0.9, 2.1, 3.3, 4.5, 5.6]) {
    const p = lakeAt(t, 6.5);
    const q = lakeAt(t, 0);
    out.push({ x: p.x, z: p.z, rot: Math.atan2(q.x - p.x, q.z - p.z), y: 0 });
  }
  return out;
})();

/**
 * The logs round each campfire (two: one between the tent and the fire, one beyond it), a person each, sitting facing
 * the fire (see Camps, which draws them there).
 */
export const LOG_SEATS: Bench[] = CAMPS.flatMap((c) => {
  const f = fireOf(c);
  const dx = Math.sin(c.rot);
  const dz = Math.cos(c.rot);
  return [
    { x: f.x - dx * LOG_OUT, z: f.z - dz * LOG_OUT, rot: c.rot, y: 0 },
    { x: f.x + dx * LOG_OUT, z: f.z + dz * LOG_OUT, rot: c.rot + Math.PI, y: 0 },
  ];
});

/** Each bench seats two: its left and right halves (a seat is where a person's hips go, facing the bench's way); each log one. */
export const SEATS: Bench[] = [
  ...BENCHES.flatMap((b) => [-0.48, 0.48].map((o) => ({ x: b.x + Math.cos(b.rot) * o, z: b.z - Math.sin(b.rot) * o, rot: b.rot, y: b.y }))),
  ...LOG_SEATS,
];

/** The lake's water lies this far below the ground; its fence stands this far out past the shore (the beach outside it). */
export const LAKE_LEVEL = -0.9;
export const LAKE_FENCE = 0.6; // (at the water's edge, inside the sand: the beach is walked on)
/** The pier (see pierGeometry); PIER_A: the angle round the lake where it meets the shore (its gate in the fence). */
export const PIER = pierGeometry();
export const PIER_A = PIER.gate;
/** The gap in the fence by the pier: the pier's width and a little either side, as an angle (centred on the pier). */
const PIER_GAP = PIER.gap;
/** Whether a spot is on the pier's deck. */
export function onPier(x: number, z: number) {
  const dx = x - PIER.x;
  const dz = z - PIER.z;
  // (into the pier's own frame: its length along x)
  const lx = dx * Math.cos(PIER.rot) - dz * Math.sin(PIER.rot);
  const lz = dx * Math.sin(PIER.rot) + dz * Math.cos(PIER.rot);
  return Math.abs(lx) < PIER.len / 2 && Math.abs(lz) < PIER.w / 2 - 0.1;
}
/** Where the fence's posts go: round the lake LAKE_FENCE m out, about every 3 m, none in the pier's gap (or where the road out joins). */
export const LAKE_FENCE_POSTS: Pt[][] = (() => {
  const runs: Pt[][] = [];
  let run: Pt[] = [];
  const n = 150;
  for (let k = 0; k <= n; k++) {
    const a = PIER_A + PIER_GAP + ((Math.PI * 2 - 2 * PIER_GAP) * k) / n;
    run.push(lakeAt(a, LAKE_FENCE));
  }
  runs.push(run);
  run = [];
  return runs;
})();

/**
 * The pier: out from the shore into the water (pointing at the lake's middle), its middle, its turn (its length along its
 * own x), its size, its deck's height; where its shore end meets the fence (`gate`, an angle round the lake) and the gap
 * the fence leaves for it there (`gap`, an angle either side). A function (hoisted): the town's layout needs it too.
 */
function pierGeometry() {
  const mid = lakeAt(0.35, -5);
  const rot = Math.atan2(-(LAKE.z - mid.z), LAKE.x - mid.x);
  const len = 12;
  const w = 2.4;
  // (its shore end: back from the middle, away from the lake's middle)
  const end = { x: mid.x - Math.cos(rot) * (len / 2), z: mid.z + Math.sin(rot) * (len / 2) };
  const gate = Math.atan2((end.z - LAKE.z) * LAKE.rx, (end.x - LAKE.x) * LAKE.rz);
  const f = lakeAt(gate, 0.6);
  const gap = (w / 2 + 0.4) / Math.hypot(f.x - LAKE.x, f.z - LAKE.z);
  return { ...mid, rot, len, w, top: 0.35, gate, gap };
}

/** Keeps a spot out of the lake's water (pushes it back to the shore). */
export function keepOutOfLake(p: { x: number; z: number }) {
  if (onPier(p.x, p.z)) return;
  // stepping off the pier's end or sides over the water: held at its edge (not pushed back to the shore)
  {
    const dx = p.x - PIER.x;
    const dz = p.z - PIER.z;
    const c = Math.cos(PIER.rot);
    const sn = Math.sin(PIER.rot);
    const lx = dx * c - dz * sn;
    const lz = dx * sn + dz * c;
    const out = lakeAt(Math.atan2((p.z - LAKE.z) * LAKE.rx, (p.x - LAKE.x) * LAKE.rz), 0);
    const wet = Math.hypot(p.x - LAKE.x, p.z - LAKE.z) < Math.hypot(out.x - LAKE.x, out.z - LAKE.z);
    if (wet && Math.abs(lx) < PIER.len / 2 + 2 && Math.abs(lz) < PIER.w / 2 + 2) {
      const hx = Math.max(-PIER.len / 2 + 0.05, Math.min(PIER.len / 2 - 0.05, lx));
      const hz = Math.max(-PIER.w / 2 + 0.15, Math.min(PIER.w / 2 - 0.15, lz));
      // (back out of the pier's frame)
      p.x = PIER.x + hx * c + hz * sn;
      p.z = PIER.z - hx * sn + hz * c;
      return;
    }
  }
  const a = Math.atan2((p.z - LAKE.z) * LAKE.rx, (p.x - LAKE.x) * LAKE.rz);
  const d = Math.hypot(p.x - LAKE.x, p.z - LAKE.z);
  const at = (out: number) => {
    const q = lakeAt(a, out);
    return Math.hypot(q.x - LAKE.x, q.z - LAKE.z);
  };
  const fence = at(LAKE_FENCE);
  if (d >= fence || d < 1e-6) return;
  const gap = Math.abs(Math.atan2(Math.sin(a - PIER_A), Math.cos(a - PIER_A))) < PIER_GAP;
  // in the gap by the pier: down to the water's edge; anywhere else inside the fence: back out past it
  const to = gap ? Math.max(d, at(0)) : fence + 0.05;
  p.x = LAKE.x + ((p.x - LAKE.x) / d) * to;
  p.z = LAKE.z + ((p.z - LAKE.z) / d) * to;
}

/** The park's pond: its middle, its size, its wavy edge (like the lake's, its own way). */
export const POND = { x: edgeX(PARK[0]) + BLOCK / 2, z: edgeZ(PARK[1]) + BLOCK / 2, r: 6.2 };
export const pondK = (a: number) => 1 + 0.16 * Math.sin(2 * a + 2.4) + 0.1 * Math.sin(3 * a + 0.3) + 0.05 * Math.sin(5 * a + 1.7);
export const pondAt = (a: number, out = 0): Pt => ({
  x: POND.x + Math.cos(a) * (POND.r * pondK(a) * 1.15 + out),
  z: POND.z + Math.sin(a) * (POND.r * pondK(a) * 0.9 + out),
});
/** Keeps a spot out of the pond (back to its edge). */
export function keepOutOfPond(p: { x: number; z: number }) {
  const a = Math.atan2((p.z - POND.z) / 0.9, (p.x - POND.x) / 1.15);
  const d = Math.hypot(p.x - POND.x, p.z - POND.z);
  const e = pondAt(a, 0.3);
  const r = Math.hypot(e.x - POND.x, e.z - POND.z);
  if (d < r && d > 1e-6) {
    p.x = POND.x + ((p.x - POND.x) / d) * r;
    p.z = POND.z + ((p.z - POND.z) / d) * r;
  }
}

/* --------------------------------------------------------------------- the traffic --------------------------------------------------------------------- */

/** The traffic lights: at the crossroads by the filling station and the grocery (four ways). */
export const LIGHTS = { x: roadX(2), z: roadZ(1) };
/** The lights' round, in s: north–south green, then yellow, then all red; then east–west the same. */
const LIGHT = { green: 9, yellow: 2, red: 1 };
const LIGHT_ROUND = 2 * (LIGHT.green + LIGHT.yellow + LIGHT.red);
export type Lamp = "green" | "yellow" | "red";
/** What each way's lights show at the clock's `t` s: `ns` for traffic going north or south, `ew` east or west. */
export function lightsAt(t: number): { ns: Lamp; ew: Lamp } {
  const k = t % LIGHT_ROUND;
  const half = LIGHT.green + LIGHT.yellow + LIGHT.red;
  const phase = (u: number): Lamp => (u < LIGHT.green ? "green" : u < LIGHT.green + LIGHT.yellow ? "yellow" : "red");
  return k < half ? { ns: phase(k), ew: "red" } : { ns: "red", ew: phase(k - half) };
}
/** Whether a spot is in the lit crossroads (the square where the two roads cross). */
export const inLights = (x: number, z: number) => Math.abs(x - LIGHTS.x) < ROAD / 2 && Math.abs(z - LIGHTS.z) < ROAD / 2;

/** A car's way round: a closed line along a road's right-hand lane, its colour, where on it it starts (0–1). */
export type Route = { pts: Pt[]; lens: number[]; total: number; colour: string; at: number; kind: "car" | "bike" };
const LANE = 2.5;
function route(pts: Pt[], colour: string, at: number, kind: Route["kind"] = "car"): Route {
  const lens = pts.map((p, i) => Math.hypot(pts[(i + 1) % pts.length].x - p.x, pts[(i + 1) % pts.length].z - p.z));
  return { pts, lens, total: lens.reduce((a, b) => a + b, 0), colour, at, kind };
}
/**
 * Round a rectangle of road centre lines, driving on the right (clockwise on the map: the lane inside it; else outside),
 * its corners rounded (a turn is a curve, not a swing on the spot): the inside lane tighter, the outside one wider.
 */
function rectRoute(x0: number, z0: number, x1: number, z1: number, cw: boolean, colour: string, at: number, kind: Route["kind"] = "car") {
  const o = cw ? LANE : -LANE;
  const ax = x0 + o;
  const bx = x1 - o;
  const az = z0 + o;
  const bz = z1 - o;
  const r = cw ? 4.5 : 7.5;
  // clockwise round the rectangle, each corner a quarter circle (from the top-left: along the top first)
  const corners: [number, number, number][] = [
    [bx - r, az + r, -Math.PI / 2],
    [bx - r, bz - r, 0],
    [ax + r, bz - r, Math.PI / 2],
    [ax + r, az + r, Math.PI],
  ];
  const pts: Pt[] = [];
  for (const [cx, cz, a0] of corners)
    for (let k = 0; k <= 6; k++) {
      const a = a0 + (k / 6) * (Math.PI / 2);
      pts.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r });
    }
  return route(cw ? pts : pts.reverse(), colour, at, kind);
}
/** Round the lake, on its road's right-hand lane. */
function lakeRoute(cw: boolean, colour: string, at: number) {
  const n = 120;
  const o = cw ? -LANE : LANE;
  const pts = [...Array(n).keys()].map((k) => lakeAt((k / n) * Math.PI * 2, LAKE.road.off + o));
  return route(cw ? pts : pts.reverse(), colour, at);
}
export const ROUTES: Route[] = [
  rectRoute(roadX(0), roadZ(0), roadX(2), roadZ(2), true, "#dc2626", 0),
  rectRoute(roadX(1), roadZ(1), roadX(4), roadZ(3), false, "#2563eb", 0.3),
  rectRoute(roadX(0), roadZ(0), roadX(4), roadZ(3), true, "#f8fafc", 0.6),
  rectRoute(RING.x0, RING.z0, RING.x1, RING.z1, true, "#facc15", 0.1),
  rectRoute(RING.x0, RING.z0, RING.x1, RING.z1, false, "#16a34a", 0.55),
  rectRoute(roadX(GRID_C), roadZ(0), RING.x1, RING.z1, false, "#a855f7", 0.4),
  // (two more through the lit crossroads, so there's traffic at the lights)
  rectRoute(roadX(2), roadZ(0), roadX(3), roadZ(2), false, "#ec4899", 0.15),
  rectRoute(roadX(1), roadZ(1), roadX(2), roadZ(3), true, "#64748b", 0.5),
  lakeRoute(true, "#0ea5e9", 0.2),
  lakeRoute(false, "#f97316", 0.7),
  // food delivery riders on motorbikes (their colour: the box's)
  rectRoute(roadX(0), roadZ(1), roadX(3), roadZ(3), true, "#16a34a", 0.35, "bike"),
  rectRoute(roadX(1), roadZ(0), roadX(4), roadZ(2), false, "#ea580c", 0.8, "bike"),
  rectRoute(roadX(2), roadZ(1), roadX(4), roadZ(3), true, "#16a34a", 0.05, "bike"),
  // two more delivery riders: round the west blocks, and the north ones
  rectRoute(roadX(0), roadZ(0), roadX(1), roadZ(3), false, "#ea580c", 0.25, "bike"),
  rectRoute(roadX(2), roadZ(0), roadX(4), roadZ(1), true, "#16a34a", 0.7, "bike"),
  // a second car on each of the two longest (the ring road, both ways), half a lap behind the first
  rectRoute(RING.x0, RING.z0, RING.x1, RING.z1, true, "#0f766e", 0.6),
  rectRoute(RING.x0, RING.z0, RING.x1, RING.z1, false, "#be123c", 0.05),
];
/** Where a car on a route is at `s` (0–1 round it), and its heading (radians about y). */
export function carAt(rt: Route, s: number) {
  let d = (((s % 1) + 1) % 1) * rt.total;
  const n = rt.pts.length;
  for (let i = 0; i < n; i++) {
    if (d <= rt.lens[i]) {
      const a = rt.pts[i];
      const b = rt.pts[(i + 1) % n];
      const f = d / (rt.lens[i] || 1);
      return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, heading: Math.atan2(b.x - a.x, b.z - a.z), total: rt.total };
    }
    d -= rt.lens[i];
  }
  return { x: rt.pts[0].x, z: rt.pts[0].z, heading: 0, total: rt.total };
}

/** The few people walking about: each round a block's pavement. */
export const WALKERS: { c: number; r: number; at: number; shirt: string; pants: string; speed: number }[] = [
  { c: 0, r: 0, at: 0, shirt: "#f97316", pants: "#1f2937", speed: 1.3 },
  { c: 1, r: 1, at: 0.5, shirt: "#22c55e", pants: "#334155", speed: 1.1 },
  { c: 2, r: 1, at: 0.2, shirt: "#a855f7", pants: "#111827", speed: 1.4 },
  { c: 3, r: 2, at: 0.7, shirt: "#0ea5e9", pants: "#3f3f46", speed: 1.2 },
];
/**
 * A walker's way round its block: a square WALK_IN m inside the block's edge, on the pavement between the trees (1 m in)
 * and the buildings (2 m in at the nearest: a walker 2.2 m in brushed through their walls).
 */
const WALK_IN = 1.55;
export function walkAt(w: (typeof WALKERS)[number], s: number) {
  const x0 = edgeX(w.c) + WALK_IN;
  const z0 = edgeZ(w.r) + WALK_IN;
  const side = BLOCK - 2 * WALK_IN;
  const d = ((((s % 1) + 1) % 1) * 4) % 4;
  const k = Math.floor(d);
  const f = d - k;
  const pts: Pt[] = [
    { x: x0, z: z0 },
    { x: x0 + side, z: z0 },
    { x: x0 + side, z: z0 + side },
    { x: x0, z: z0 + side },
  ];
  const a = pts[k];
  const b = pts[(k + 1) % 4];
  return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, heading: Math.atan2(b.x - a.x, b.z - a.z), side: side * 4 };
}

/** People strolling round the big lake on its sand (LAKE_WALK m out from the water), some each way. */
export const LAKE_WALK = 1.9;
export const LAKE_WALKERS: { at: number; dir: 1 | -1; speed: number }[] = [
  { at: 0.05, dir: 1, speed: 1.0 },
  { at: 0.3, dir: -1, speed: 1.2 },
  { at: 0.55, dir: 1, speed: 0.9 },
  { at: 0.8, dir: -1, speed: 1.1 },
];
/** The stroll's way round, by distance: points LAKE_WALK m out, with how far round each is (m). */
const LAKE_PATH = (() => {
  const pts: (Pt & { d: number })[] = [];
  let d = 0;
  for (let k = 0; k <= 720; k++) {
    const p = lakeAt((k / 720) * Math.PI * 2, LAKE_WALK);
    if (k) d += Math.hypot(p.x - pts[k - 1].x, p.z - pts[k - 1].z);
    pts.push({ ...p, d });
  }
  return { pts, total: d };
})();
/** Where a lake walker is after `t` s of strolling, and which way they face. */
export function lakeWalkAt(w: (typeof LAKE_WALKERS)[number], t: number) {
  const { pts, total } = LAKE_PATH;
  const d = (((w.at * total + w.dir * t * w.speed) % total) + total) % total;
  let lo = 0;
  let hi = pts.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (pts[mid].d <= d) lo = mid;
    else hi = mid;
  }
  const a = pts[lo];
  const b = pts[hi];
  const f = (d - a.d) / Math.max(1e-6, b.d - a.d);
  const heading = Math.atan2((b.x - a.x) * w.dir, (b.z - a.z) * w.dir);
  return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, heading };
}

/** The day: a whole day and night every CYCLE s of the wall clock, so everyone sees the same hour. */
export const CYCLE = 24 * 60; // (24 min: was 12, doubled)
/** The day held at one hour (a number), or going round (null: night and day, a CYCLE each). */
export const DAY_HELD: number | null = null;
export const hourNow = (ms = Date.now()) => DAY_HELD ?? (((ms / 1000) % CYCLE) / CYCLE) * 24;

/** Whether a spot is on a block's raised pavement (16 cm up), not on a road or elsewhere. */
export function onPavement(x: number, z: number) {
  const c = Math.floor((x - edgeX(0)) / STEP);
  const r = Math.floor((z - edgeZ(0)) / STEP);
  if (c < 0 || r < 0 || c >= GRID_C || r >= GRID_R) return false;
  return x - edgeX(c) <= BLOCK && z - edgeZ(r) <= BLOCK;
}

/* ------------------------------------------------------------------ getting about the town's roads ------------------------------------------------------------------ */

// The town's roads are a full grid (every road west–east crosses every one north–south): its crossroads, the road
// lines between them. A way between two crossroads is along one road then the other.
const GX = Array.from({ length: GRID_C + 1 }, (_, i) => roadX(i));
const GZ = Array.from({ length: GRID_R + 1 }, (_, j) => roadZ(j));
type Node = [number, number];
/** The nearest spot on the town's roads (their middle lines), and the crossroads at either end of that stretch. */
export function nearestTownRoad(x: number, z: number): { x: number; z: number; ends: [Node, Node] } {
  let best = {
    x,
    z,
    d: Infinity,
    ends: [
      [0, 0],
      [0, 0],
    ] as [Node, Node],
  };
  const clampTo = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  // along each west–east road (a row), and each north–south one (a column)
  GZ.forEach((rz, j) => {
    const px = clampTo(x, GX[0], GX[GRID_C]);
    const d = Math.hypot(px - x, rz - z);
    if (d < best.d) {
      let i = 0;
      while (i < GRID_C - 1 && GX[i + 1] <= px) i++;
      best = {
        x: px,
        z: rz,
        d,
        ends: [
          [i, j],
          [i + 1, j],
        ],
      };
    }
  });
  GX.forEach((rx, i) => {
    const pz = clampTo(z, GZ[0], GZ[GRID_R]);
    const d = Math.hypot(rx - x, pz - z);
    if (d < best.d) {
      let j = 0;
      while (j < GRID_R - 1 && GZ[j + 1] <= pz) j++;
      best = {
        x: rx,
        z: pz,
        d,
        ends: [
          [i, j],
          [i, j + 1],
        ],
      };
    }
  });
  return { x: best.x, z: best.z, ends: best.ends };
}
/** The way along the town's roads from one spot to another (each first brought onto its nearest road): the points to go by. */
export function townRoute(from: Pt, to: Pt): Pt[] {
  const a = nearestTownRoad(from.x, from.z);
  const b = nearestTownRoad(to.x, to.z);
  const at = (n: Node): Pt => ({ x: GX[n[0]], z: GZ[n[1]] });
  const same = (m: Node, n: Node) => m[0] === n[0] && m[1] === n[1];
  // (both on the one stretch: straight along it)
  if ((same(a.ends[0], b.ends[0]) && same(a.ends[1], b.ends[1])) || Math.hypot(a.x - b.x, a.z - b.z) < 0.5)
    return [
      { x: a.x, z: a.z },
      { x: b.x, z: b.z },
    ];
  let best: Pt[] = [];
  let bestLen = Infinity;
  for (const m of a.ends)
    for (const n of b.ends) {
      // m → along its row to n's column → down that column to n
      const corner: Node = [n[0], m[1]];
      const pts = [{ x: a.x, z: a.z }, at(m), at(corner), at(n), { x: b.x, z: b.z }];
      const len = pts.slice(1).reduce((t, p, k) => t + Math.hypot(p.x - pts[k].x, p.z - pts[k].z), 0);
      if (len < bestLen) {
        bestLen = len;
        best = pts;
      }
    }
  // (no standing still at a corner twice)
  return best.filter((p, k) => k === 0 || Math.hypot(p.x - best[k - 1].x, p.z - best[k - 1].z) > 0.01);
}

/** The lake road's middle line, as points (for telling whether one stands on it). */
let lakeRoadPts: Pt[] | null = null;
/** On a road (the town's streets, or the one round the lake), or a metre off its edge: where one's own bike may be got on. */
export function onRoad(x: number, z: number) {
  const m = 1;
  if (ROADS.some((r) => x >= r.x0 - m && x <= r.x1 + m && z >= r.z0 - m && z <= r.z1 + m)) return true;
  lakeRoadPts ??= Array.from({ length: 240 }, (_, k) => lakeAt((k / 240) * Math.PI * 2, LAKE.road.off));
  const half = LAKE.road.w / 2 + m;
  return lakeRoadPts.some((p) => Math.abs(p.x - x) < half + 2 && Math.abs(p.z - z) < half + 2 && Math.hypot(p.x - x, p.z - z) < half);
}

/* ------------------------------------------------------------------ the race track ------------------------------------------------------------------ */

/** A closed Catmull-Rom curve through `pts`, sampled about every `step` m. */
function loop(pts: Pt[], step: number): Pt[] {
  const out: Pt[] = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const k = Math.max(2, Math.ceil(Math.hypot(p2.x - p1.x, p2.z - p1.z) / step));
    for (let j = 0; j < k; j++) {
      const t = j / k;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: f(p0.x, p1.x, p2.x, p3.x), z: f(p0.z, p1.z, p2.z, p3.z) });
    }
  }
  return out;
}

/**
 * Rounds a closed line off (each point drawn towards its neighbours, `times` over), then spreads its points out evenly
 * again (1.5 m apart): no bend left tight enough for the inside edge, kerb and barrier to fold over.
 */
function smooth(pts: Pt[], times: number): Pt[] {
  let p = pts;
  for (let t = 0; t < times; t++) {
    const n = p.length;
    p = p.map((q, i) => {
      const a = p[(i - 1 + n) % n];
      const b = p[(i + 1) % n];
      return { x: (a.x + 2 * q.x + b.x) / 4, z: (a.z + 2 * q.z + b.z) / 4 };
    });
  }
  // even spacing
  const n = p.length;
  const seg = p.map((q, i) => Math.hypot(p[(i + 1) % n].x - q.x, p[(i + 1) % n].z - q.z));
  const total = seg.reduce((x, y) => x + y, 0);
  const count = Math.round(total / 1.5);
  const out: Pt[] = [];
  let i = 0;
  let acc = 0;
  for (let k = 0; k < count; k++) {
    const want = (k / count) * total;
    while (acc + seg[i] < want) acc += seg[i++];
    const f = (want - acc) / (seg[i] || 1);
    const a = p[i];
    const b = p[(i + 1) % n];
    out.push({ x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f });
  }
  return out;
}
const TRACK_SMOOTH = 160;

const TCX = (TRACK_AREA.x0 + TRACK_AREA.x1) / 2;
const TCZ = (TRACK_AREA.z0 + TRACK_AREA.z1) / 2;
/** The track's line, round the middle of its ground (105 × 128 m): a long winding loop, hairpins and S bends. */
const TRACK_KNOTS: Pt[] = [
  [-38, 46],
  [-16, 55],
  [6, 45],
  [28, 53],
  [42, 34],
  [27, 17],
  [41, 0],
  [41, -22],
  [26, -34],
  [35, -51],
  [15, -58],
  [-2, -46],
  [-22, -57],
  [-41, -42],
  [-35, -20],
  [-22, -6],
  [-38, 8],
  [-41, 28],
].map(([x, z]) => ({ x: TCX + x, z: TCZ + z }));

export const TRACK_W = 8;
/** The track: its centre line (closed, a point about every 1.5 m), the left and right edges, its length. */
export const TRACK = (() => {
  const mid = smooth(loop(TRACK_KNOTS, 1.5), TRACK_SMOOTH);
  const n = mid.length;
  const left: Pt[] = [];
  const right: Pt[] = [];
  let length = 0;
  mid.forEach((p, i) => {
    const a = mid[(i - 1 + n) % n];
    const b = mid[(i + 1) % n];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const d = Math.hypot(dx, dz) || 1;
    // (left of the way it runs: −z turned … the normal in the ground plane)
    const nx = -dz / d;
    const nz = dx / d;
    left.push({ x: p.x + (nx * TRACK_W) / 2, z: p.z + (nz * TRACK_W) / 2 });
    right.push({ x: p.x - (nx * TRACK_W) / 2, z: p.z - (nz * TRACK_W) / 2 });
    length += Math.hypot(mid[(i + 1) % n].x - p.x, mid[(i + 1) % n].z - p.z);
  });
  return { mid, left, right, length };
})();

/** The gate (on the south side, off the road), and the start line: the centre line's point nearest the gate. */
export const TRACK_GATE_AT: Pt = { x: TCX, z: TRACK_AREA.z1 - 3 };
export const TRACK_START = TRACK.mid.reduce(
  (best, p, i) =>
    Math.hypot(p.x - TRACK_GATE_AT.x, p.z - TRACK_GATE_AT.z) <
    Math.hypot(TRACK.mid[best].x - TRACK_GATE_AT.x, TRACK.mid[best].z - TRACK_GATE_AT.z)
      ? i
      : best,
  0,
);

/** The barriers: each side's line pushed out 1 m past the edge, with a way in by the gate (both sides, so one can walk on). */
export const BARRIERS: Pt[][] = (() => {
  const n = TRACK.mid.length;
  const off = (side: Pt[], i: number) => {
    const m = TRACK.mid[i];
    const e = side[i];
    const k = (TRACK_W / 2 + 1) / (TRACK_W / 2);
    return { x: m.x + (e.x - m.x) * k, z: m.z + (e.z - m.z) * k };
  };
  // (the gap: a few points either side of the start line, on both sides)
  const gap = (i: number) => {
    const d = Math.min(Math.abs(i - TRACK_START), n - Math.abs(i - TRACK_START));
    return d <= 4;
  };
  const runs: Pt[][] = [];
  for (const side of [TRACK.left, TRACK.right]) {
    let run: Pt[] = [];
    for (let k = 0; k <= n; k++) {
      const i = (TRACK_START + 5 + k) % n;
      if (gap(i)) {
        if (run.length > 1) runs.push(run);
        run = [];
        continue;
      }
      run.push(off(side, i));
    }
    if (run.length > 1) runs.push(run);
  }
  return runs;
})();

/** Pushes a circle (`p`, radius `r`) off the barriers (it walks along them, never through). */
export function pushFromBarriers(p: { x: number; z: number }, r: number) {
  if (p.x < TRACK_AREA.x0 - 2 || p.x > TRACK_AREA.x1 + 2 || p.z < TRACK_AREA.z0 - 2 || p.z > TRACK_AREA.z1 + 2) return;
  const reach = r + 0.15; // (the barrier's half thickness)
  for (const run of BARRIERS)
    for (let i = 0; i + 1 < run.length; i++) {
      const a = run[i];
      const b = run[i + 1];
      const vx = b.x - a.x;
      const vz = b.z - a.z;
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.z - a.z) * vz) / (vx * vx + vz * vz || 1)));
      const cx = a.x + vx * t;
      const cz = a.z + vz * t;
      const dx = p.x - cx;
      const dz = p.z - cz;
      const d = Math.hypot(dx, dz);
      if (d < reach && d > 1e-6) {
        p.x = cx + (dx / d) * reach;
        p.z = cz + (dz / d) * reach;
      }
    }
}

/* ------------------------------------------------------------------ the track's lamps ------------------------------------------------------------------ */

/**
 * Street lamps all along the race track, just outside its barriers, every TRACK_LAMP_EVERY m, either side in turn (none
 * where a spot would be too near another stretch of the track, or in a wall). Added to WORLD.lamps here, once the track is
 * known (WORLD is built before it).
 */
const TRACK_LAMP_EVERY = 13;
const TRACK_LAMP_OUT = TRACK_W / 2 + 2.2;
{
  const mid = TRACK.mid;
  const n = mid.length;
  let run = TRACK_LAMP_EVERY / 2;
  let side = 1;
  for (let i = 0; i < n; i++) {
    const a = mid[i];
    const b = mid[(i + 1) % n];
    run += Math.hypot(b.x - a.x, b.z - a.z);
    if (run < TRACK_LAMP_EVERY) continue;
    run = 0;
    const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const nx = -(b.z - a.z) / len;
    const nz = (b.x - a.x) / len;
    const p = { x: a.x + nx * TRACK_LAMP_OUT * side, z: a.z + nz * TRACK_LAMP_OUT * side };
    side = -side;
    const nearTrack = mid.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < TRACK_LAMP_OUT - 0.4);
    const inWall = WORLD.walls.some((w) => p.x > w.x0 - 0.8 && p.x < w.x1 + 0.8 && p.z > w.z0 - 0.8 && p.z < w.z1 + 0.8);
    // (and none in the way in: the gate, through the barriers' opening at the start, to the leaderboard's podium)
    const gx = PODIUM.x - TRACK_GATE_AT.x;
    const gz = PODIUM.z - TRACK_GATE_AT.z;
    const f = Math.max(0, Math.min(1, ((p.x - TRACK_GATE_AT.x) * gx + (p.z - TRACK_GATE_AT.z) * gz) / (gx * gx + gz * gz)));
    const onWayIn = Math.hypot(p.x - (TRACK_GATE_AT.x + gx * f), p.z - (TRACK_GATE_AT.z + gz * f)) < 6;
    const atStart = Math.hypot(p.x - mid[TRACK_START].x, p.z - mid[TRACK_START].z) < 10;
    if (!nearTrack && !inWall && !onWayIn && !atStart) WORLD.lamps.push(p);
  }
}

/* ------------------------------------------------------------------ teleporting ------------------------------------------------------------------ */

/**
 * Where a pin on the map takes you: in the funfair or on the race track's ground, just outside its gate (facing it);
 * anywhere else, the middle of the nearest road (the town's, the ring, the lake's), facing along it. `place`: what to
 * call it.
 */
export function teleportSpot(x: number, z: number): { x: number; z: number; h: number; place: string; plot?: number } {
  const inside = (b: Box) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
  // a building or a plot (a tap on it, or a metre round it): the lane of the road in front of its door, facing the door
  const around = (c: { x: number; z: number; w: number; d: number }) =>
    Math.abs(x - c.x) <= c.w / 2 + TAP_SLACK && Math.abs(z - c.z) <= c.d / 2 + TAP_SLACK;
  const b = WORLD.buildings.find(around);
  if (b) {
    const lane = laneBefore(b);
    if (lane) return { ...lane, place: BUILDINGS[b.id].name };
  }
  const pl = WORLD.plots.find(around);
  if (pl) {
    const lane = laneBefore(pl);
    if (lane) return { ...lane, place: `Ô đất ${pl.n}`, plot: pl.n };
  }
  // the balloon's pad, the tower: beside them
  if (Math.hypot(x - BALLOON.x, z - BALLOON.z) < BALLOON.r + 2)
    return { x: BALLOON.x + BALLOON.r - 1, z: BALLOON.z + 1.5, h: 0, place: "Khinh khí cầu" };
  if (Math.hypot(x - TOWER.x, z - TOWER.z) < TOWER.w + 2)
    return { x: TOWER.x, z: TOWER.z + TOWER.w / 2 + 1.5, h: 0, place: "Đài quan sát" };
  if (inside(FUNFAIR)) return { x: FAIR.gate.x, z: FUNFAIR.z1 + 1.2, h: Math.PI, place: "Cổng khu vui chơi" };
  if (inside(TRACK_AREA)) return { x: TRACK_GATE_AT.x, z: TRACK_AREA.z1 + 1.5, h: Math.PI, place: "Cổng trường đua" };
  let best = { x, z, h: 0, d: Infinity };
  const consider = (ax: number, az: number, bx: number, bz: number) => {
    const dx = bx - ax;
    const dz = bz - az;
    const len2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2));
    const px = ax + dx * t;
    const pz = az + dz * t;
    const d = Math.hypot(px - x, pz - z);
    if (d < best.d) best = { x: px, z: pz, h: Math.atan2(dx, dz), d };
  };
  // the roads' middle lines (each road's long way)
  for (const r of ROADS) {
    const cx = (r.x0 + r.x1) / 2;
    const cz = (r.z0 + r.z1) / 2;
    if (r.x1 - r.x0 > r.z1 - r.z0) consider(r.x0 + ROAD / 2, cz, r.x1 - ROAD / 2, cz);
    else consider(cx, r.z0 + ROAD / 2, cx, r.z1 - ROAD / 2);
  }
  // the lake's road, round it
  const n = 240;
  for (let k = 0; k < n; k++) {
    const a = lakeAt((k / n) * Math.PI * 2, LAKE.road.off);
    const b = lakeAt(((k + 1) / n) * Math.PI * 2, LAKE.road.off);
    consider(a.x, a.z, b.x, b.z);
  }
  return { x: best.x, z: best.z, h: best.h, place: "Đường gần nhất" };
}
