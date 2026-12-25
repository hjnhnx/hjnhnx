"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { NIGHT } from "./parts";

// Every bike there is to ride in town, in 3D, each as near its real self as a few shapes allow: built from its
// measurements (wheelbase, wheels, seat height) and its looks (fairing or none, its headlights, its exhaust, a trellis
// frame, gold forks, spoked wheels, a boxer twin, panniers…), in the rider's own paint. Its front: +z; the ground: y 0.
// The race track's rental is a Ducati Panigale V4S. A wheelchair and a bicycle are their own things.

type Kind = "sport" | "naked" | "retro" | "underbone" | "scooter" | "dirt" | "adventure" | "cruiser" | "scrambler" | "touring";
type Light = "round" | "twin" | "slit" | "bar" | "fox" | "stack";
type Spec = {
  kind: Kind;
  /** wheelbase, wheel radius, tyre width, seat height (m); a front wheel of its own size */
  wb: number;
  r: number;
  tw: number;
  seat: number;
  rf?: number;
  twf?: number;
  light: Light;
  exhaust: "side" | "under" | "high" | "twin" | "none";
  /** frame, rims, forks: their colours (the paint is the rider's) */
  frame?: string;
  rim?: string;
  fork?: string;
  trellis?: boolean;
  spokes?: boolean;
  /** the Panigale's winglets, a boxer twin's cylinders, aluminium panniers */
  wings?: boolean;
  boxer?: boolean;
  panniers?: boolean;
  /** bigger or smaller all over */
  size?: number;
};

const GOLD = "#d4a017";
const SPECS: Record<string, Spec> = {
  rental: { kind: "sport", wb: 1.47, r: 0.31, tw: 0.2, seat: 0.84, light: "slit", exhaust: "under", fork: GOLD, wings: true },
  r15: { kind: "sport", wb: 1.33, r: 0.3, tw: 0.14, seat: 0.82, light: "twin", exhaust: "side" },
  cbr150: { kind: "sport", wb: 1.31, r: 0.3, tw: 0.14, seat: 0.79, light: "twin", exhaust: "side" },
  rc390: {
    kind: "sport",
    wb: 1.34,
    r: 0.3,
    tw: 0.15,
    seat: 0.82,
    light: "bar",
    exhaust: "side",
    frame: "#f26a21",
    trellis: true,
    rim: "#f26a21",
  },
  ninja650: { kind: "sport", wb: 1.41, r: 0.3, tw: 0.16, seat: 0.79, light: "twin", exhaust: "under" },
  hayabusa: { kind: "sport", wb: 1.48, r: 0.31, tw: 0.19, seat: 0.8, light: "stack", exhaust: "twin", size: 1.08, fork: GOLD },
  tfx: { kind: "naked", wb: 1.35, r: 0.3, tw: 0.14, seat: 0.8, light: "bar", exhaust: "side" },
  mt15: { kind: "naked", wb: 1.33, r: 0.3, tw: 0.14, seat: 0.81, light: "fox", exhaust: "under" },
  mt09: { kind: "naked", wb: 1.43, r: 0.31, tw: 0.18, seat: 0.83, light: "fox", exhaust: "under", size: 1.04, fork: GOLD },
  z1000: { kind: "naked", wb: 1.44, r: 0.31, tw: 0.19, seat: 0.82, light: "twin", exhaust: "twin", size: 1.05 },
  z300: { kind: "naked", wb: 1.41, r: 0.3, tw: 0.15, seat: 0.79, light: "twin", exhaust: "side" },
  duke790: { kind: "naked", wb: 1.48, r: 0.31, tw: 0.18, seat: 0.83, light: "bar", exhaust: "under", frame: "#f26a21", trellis: true },
  cb650r: { kind: "naked", wb: 1.45, r: 0.31, tw: 0.18, seat: 0.81, light: "round", exhaust: "under", fork: GOLD, rim: "#1f2937" },
  trident660: { kind: "retro", wb: 1.4, r: 0.31, tw: 0.17, seat: 0.8, light: "round", exhaust: "under" },
  monster821: { kind: "naked", wb: 1.48, r: 0.31, tw: 0.18, seat: 0.81, light: "round", exhaust: "twin", frame: "#dc2626", trellis: true },
  speedtriple: { kind: "naked", wb: 1.44, r: 0.31, tw: 0.19, seat: 0.83, light: "twin", exhaust: "side", fork: GOLD, size: 1.04 },
  xsr155: { kind: "retro", wb: 1.33, r: 0.3, tw: 0.14, seat: 0.81, light: "round", exhaust: "side" },
  cl500: { kind: "scrambler", wb: 1.49, r: 0.32, tw: 0.15, seat: 0.79, rf: 0.34, twf: 0.12, light: "round", exhaust: "high" },
  rebel300: { kind: "cruiser", wb: 1.49, r: 0.3, tw: 0.16, seat: 0.69, light: "round", exhaust: "side" },
  h48: { kind: "cruiser", wb: 1.5, r: 0.31, tw: 0.17, seat: 0.71, twf: 0.21, light: "round", exhaust: "twin", fork: "#d1d5db", size: 1.04 },
  goldwing: { kind: "touring", wb: 1.69, r: 0.31, tw: 0.2, seat: 0.75, light: "bar", exhaust: "twin", size: 1.12, panniers: true },
  gs1250: {
    kind: "adventure",
    wb: 1.52,
    r: 0.33,
    tw: 0.17,
    seat: 0.86,
    rf: 0.35,
    twf: 0.12,
    light: "twin",
    exhaust: "side",
    boxer: true,
    panniers: true,
    frame: "#4b5563",
  },
  cb500x: { kind: "adventure", wb: 1.45, r: 0.32, tw: 0.16, seat: 0.83, rf: 0.34, twf: 0.11, light: "twin", exhaust: "side" },
  xr190l: { kind: "dirt", wb: 1.36, r: 0.33, tw: 0.11, seat: 0.87, rf: 0.36, twf: 0.09, light: "round", exhaust: "high", spokes: true },
  wr155: {
    kind: "dirt",
    wb: 1.43,
    r: 0.34,
    tw: 0.11,
    seat: 0.9,
    rf: 0.37,
    twf: 0.09,
    light: "bar",
    exhaust: "high",
    spokes: true,
    fork: GOLD,
  },
  exciter: { kind: "underbone", wb: 1.29, r: 0.29, tw: 0.11, seat: 0.79, light: "bar", exhaust: "side" },
  r150: { kind: "underbone", wb: 1.28, r: 0.29, tw: 0.11, seat: 0.76, light: "twin", exhaust: "side" },
  ebike: { kind: "scooter", wb: 1.25, r: 0.24, tw: 0.11, seat: 0.76, light: "round", exhaust: "none" },
};
const DEFAULT = SPECS.r15;

/** How high the rider sits on it, over sitting on the ground (as Person sits: hips 0.45 m under a seat's top). */
export function rideSeat(model: string) {
  if (model === "wheelchair") return 0.08;
  if (model === "bicycle") return 0.5;
  const s = SPECS[model] ?? DEFAULT;
  return s.seat * (s.size ?? 1) - 0.45;
}

/** Where its rear wheel touches the ground, behind the middle (m along it): a wheelie tips it back round there. */
export function rearWheelZ(model: string) {
  if (model === "wheelchair") return -0.2;
  if (model === "bicycle") return -0.5;
  const s = SPECS[model] ?? DEFAULT;
  return (-s.wb / 2) * (s.size ?? 1);
}

/** The bike for a model (a showroom id, or "rental"), in a paint. */
export function RideBike({ model = "rental", colour }: { model?: string; colour: string }) {
  if (model === "wheelchair") return <Wheelchair colour={colour} />;
  if (model === "bicycle") return <Bicycle colour={colour} />;
  return <Motorbike spec={SPECS[model] ?? DEFAULT} colour={colour} />;
}

/* ------------------------------------------------------------------ parts ------------------------------------------------------------------ */

/** A lamp that lights up at night (one material for all of a bike's). */
function useLamp() {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: "#fffbe6", emissive: "#fff3c4", emissiveIntensity: 0.6 }), []);
  useFrame(() => {
    m.emissiveIntensity = 0.6 + NIGHT.v * 2.6;
  });
  return m;
}

/** A wheel turning about x: a tyre, its rim (cast, or spoked), the hub. */
function Wheel({ r, tw, rim, spokes, z }: { r: number; tw: number; rim: string; spokes?: boolean; z: number }) {
  return (
    <group position={[0, r, z]} rotation-y={Math.PI / 2}>
      <mesh castShadow>
        <torusGeometry args={[r - tw * 0.45, tw * 0.5, 10, 26]} />
        <meshStandardMaterial color="#111111" roughness={0.85} />
      </mesh>
      {spokes ? (
        <>
          <mesh>
            <torusGeometry args={[r - tw * 0.95, 0.012, 6, 26]} />
            <meshStandardMaterial color="#9ca3af" metalness={0.7} roughness={0.3} />
          </mesh>
          {Array.from({ length: 8 }, (_, k) => (
            <mesh key={k} rotation-z={(k * Math.PI) / 8}>
              <boxGeometry args={[(r - tw) * 2, 0.008, 0.008]} />
              <meshStandardMaterial color="#d1d5db" metalness={0.8} />
            </mesh>
          ))}
        </>
      ) : (
        <mesh rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[r - tw * 0.85, r - tw * 0.85, tw * 0.45, 18]} />
          <meshStandardMaterial color={rim} metalness={0.5} roughness={0.4} />
        </mesh>
      )}
      <mesh rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.05, 0.05, tw + 0.04, 10]} />
        <meshStandardMaterial color="#6b7280" metalness={0.8} />
      </mesh>
    </group>
  );
}

/** A box, rounded off enough to read as a moulding (a body panel in the paint, a seat, a case). */
function Part({
  at,
  size,
  colour,
  tilt = 0,
  metal = 0.3,
  rough = 0.45,
  material,
}: {
  at: [number, number, number];
  size: [number, number, number];
  colour?: string;
  tilt?: number;
  metal?: number;
  rough?: number;
  material?: THREE.Material;
}) {
  return (
    <mesh position={at} rotation-x={tilt} castShadow material={material}>
      <boxGeometry args={size} />
      {!material && <meshStandardMaterial color={colour} metalness={metal} roughness={rough} />}
    </mesh>
  );
}

/** A tube from one point to another (forks, frame rails, bars), its radius and colour. */
function Tube({
  a,
  b,
  r,
  colour,
  metal = 0.6,
}: {
  a: [number, number, number];
  b: [number, number, number];
  r: number;
  colour: string;
  metal?: number;
}) {
  const { pos, quat, len } = useMemo(() => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const d = vb.clone().sub(va);
    return {
      pos: va.clone().add(vb).multiplyScalar(0.5),
      quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()),
      len: d.length(),
    };
  }, [a, b]);
  return (
    <mesh position={pos} quaternion={quat}>
      <cylinderGeometry args={[r, r, len, 8]} />
      <meshStandardMaterial color={colour} metalness={metal} roughness={0.35} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ motorbikes ------------------------------------------------------------------ */

function Motorbike({ spec: s, colour }: { spec: Spec; colour: string }) {
  const lamp = useLamp();
  const k = s.size ?? 1;
  const rf = s.rf ?? s.r;
  const twf = s.twf ?? s.tw;
  const fz = s.wb / 2;
  const rz = -s.wb / 2;
  const frame = s.frame ?? "#1f2937";
  const rim = s.rim ?? "#111827";
  const fork = s.fork ?? "#9ca3af";
  const seat = s.seat;
  const sport = s.kind === "sport";
  const scooter = s.kind === "scooter";
  const cruiser = s.kind === "cruiser";
  const touring = s.kind === "touring";
  const offroad = s.kind === "dirt" || s.kind === "adventure" || s.kind === "scrambler";
  // the steering head: up and back from the front axle along the fork (a cruiser's raked out further)
  const rake = cruiser ? 0.55 : offroad ? 0.45 : 0.42;
  const forkLen = seat - rf + (sport ? 0.05 : 0.18);
  const head: [number, number, number] = [0, rf + Math.cos(rake) * forkLen, fz - Math.sin(rake) * forkLen];
  const paint = { colour, metal: 0.45, rough: 0.3 };
  // the handlebar: clip-ons low (a sports bike), flat and wide, a cruiser's pulled back, a touring bike's high
  const barY = head[1] + (sport ? -0.02 : touring ? 0.16 : cruiser ? 0.2 : 0.1);
  const barW = sport ? 0.56 : offroad ? 0.82 : cruiser ? 0.8 : 0.72;
  const barZ = head[2] - (cruiser ? 0.16 : sport ? 0.04 : 0.02);
  return (
    <group scale={k}>
      <Wheel r={rf} tw={twf} rim={rim} spokes={s.spokes} z={fz} />
      <Wheel r={s.r} tw={s.tw} rim={rim} spokes={s.spokes} z={rz} />
      {/* forks, from the front axle to the steering head */}
      {[-1, 1].map((x) => (
        <Tube key={x} a={[x * (twf / 2 + 0.03), rf, fz]} b={[x * 0.07, head[1], head[2]]} r={0.028} colour={fork} />
      ))}
      {/* the handlebar */}
      <Tube a={[-barW / 2, barY, barZ]} b={[barW / 2, barY, barZ]} r={0.016} colour="#111827" />
      {[-1, 1].map((x) => (
        <Part key={x} at={[(x * barW) / 2, barY, barZ]} size={[0.1, 0.035, 0.035]} colour="#0b0b0b" rough={0.9} metal={0} />
      ))}
      {/* the swingarm, back to the rear axle */}
      <Tube a={[0.12, s.r + 0.06, -0.12 * s.wb]} b={[0.1, s.r, rz]} r={0.03} colour={sport ? "#6b7280" : frame} />
      {!sport && <Tube a={[-0.12, s.r + 0.06, -0.12 * s.wb]} b={[-0.1, s.r, rz]} r={0.03} colour={frame} />}
      {/* the engine (a scooter's hidden in its body; a boxer's cylinders out either side) */}
      {!scooter && (
        <Part
          at={[0, s.r + 0.14, 0.02 * s.wb]}
          size={[0.3, cruiser ? 0.36 : 0.32, s.wb * (cruiser ? 0.42 : 0.36)]}
          colour={cruiser ? "#9ca3af" : "#2b2f36"}
          metal={0.7}
          rough={0.35}
        />
      )}
      {s.boxer &&
        [-1, 1].map((x) => (
          <mesh key={x} position={[x * 0.27, s.r + 0.16, 0.1 * s.wb]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.07, 0.08, 0.2, 12]} />
            <meshStandardMaterial color="#9ca3af" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
      {/* the frame: rails from the head back over the engine (a trellis: a lattice of them in its colour) */}
      {[-1, 1].map((x) => (
        <Tube
          key={x}
          a={[x * 0.06, head[1] - 0.04, head[2]]}
          b={[x * 0.13, s.r + 0.16, -0.12 * s.wb]}
          r={s.trellis ? 0.018 : 0.035}
          colour={frame}
        />
      ))}
      {s.trellis &&
        [-1, 1].flatMap((x) =>
          [0.15, 0.4].map((f) => (
            <Tube
              key={`${x}${f}`}
              a={[x * 0.1, head[1] - 0.04 - f * 0.25, head[2] - f * 0.5]}
              b={[x * 0.13, s.r + 0.3, -0.05 * s.wb + f * 0.2]}
              r={0.014}
              colour={frame}
            />
          )),
        )}
      {scooter ? (
        <>
          {/* a step-through: the floorboard, the leg shield, the body over the back wheel */}
          <Part at={[0, 0.26, 0.05]} size={[0.3, 0.06, 0.55]} colour="#1f2937" />
          <Part at={[0, 0.55, fz - 0.26]} size={[0.42, 0.62, 0.12]} {...paint} tilt={-0.25} />
          <Part at={[0, seat - 0.2, rz + 0.32]} size={[0.38, 0.32, 0.7]} {...paint} />
          <Part at={[0, seat - 0.02, rz + 0.36]} size={[0.3, 0.07, 0.55]} colour="#111827" rough={0.9} metal={0} />
          <Part at={[0, head[1] + 0.02, head[2] + 0.02]} size={[0.36, 0.14, 0.18]} {...paint} />
        </>
      ) : (
        <>
          {/* the tank (a cruiser's a teardrop), the seat, the tail */}
          {cruiser ? (
            <mesh position={[0, seat + 0.06, 0.12 * s.wb]} scale={[0.17, 0.11, 0.26]} castShadow>
              <sphereGeometry args={[1, 16, 12]} />
              <meshStandardMaterial color={colour} metalness={0.5} roughness={0.25} />
            </mesh>
          ) : (
            <Part at={[0, seat + 0.04, (sport ? 0.1 : 0.12) * s.wb]} size={[0.34, 0.2, s.wb * (offroad ? 0.26 : 0.3)]} {...paint} />
          )}
          <Part
            at={[0, seat - 0.02, -0.14 * s.wb]}
            size={[touring ? 0.42 : 0.28, touring ? 0.12 : 0.08, s.wb * (offroad ? 0.42 : 0.3)]}
            colour={cruiser ? "#3b2416" : "#111827"}
            rough={0.9}
            metal={0}
          />
          {touring && <Part at={[0, seat + 0.18, -0.3 * s.wb]} size={[0.36, 0.3, 0.06]} colour="#111827" rough={0.9} metal={0} />}
          {(sport || s.kind === "naked" || s.kind === "underbone") && (
            <Part at={[0, seat + 0.06, -0.36 * s.wb]} size={[0.2, 0.1, s.wb * 0.28]} {...paint} tilt={-0.22} />
          )}
          {(s.kind === "retro" || s.kind === "scrambler" || cruiser) && (
            <Part at={[0, s.r + 0.3, rz + 0.05]} size={[0.22, 0.05, 0.3]} colour={cruiser ? "#d1d5db" : "#111827"} tilt={0.3} metal={0.6} />
          )}
        </>
      )}
      {/* a sports bike's fairing: the nose, the sides over the engine, the screen; the Panigale's winglets */}
      {sport && (
        <>
          <Part at={[0, head[1] - 0.06, head[2] + 0.18]} size={[0.4, 0.3, 0.46]} {...paint} tilt={0.35} />
          {[-1, 1].map((x) => (
            <Part key={x} at={[x * 0.17, s.r + 0.28, 0.1 * s.wb]} size={[0.06, 0.34, s.wb * 0.42]} {...paint} />
          ))}
          <mesh position={[0, head[1] + 0.12, head[2] + 0.06]} rotation-x={-0.7}>
            <planeGeometry args={[0.3, 0.24]} />
            <meshStandardMaterial color="#1e293b" transparent opacity={0.55} metalness={0.4} roughness={0.1} side={THREE.DoubleSide} />
          </mesh>
          {s.wings &&
            [-1, 1].map((x) => (
              <Part
                key={x}
                at={[x * 0.25, head[1] - 0.08, head[2] + 0.22]}
                size={[0.12, 0.02, 0.16]}
                colour={colour}
                metal={0.45}
                rough={0.3}
              />
            ))}
        </>
      )}
      {/* an adventure bike's beak and tall screen; a dirt bike's high front mudguard and number plate */}
      {s.kind === "adventure" && (
        <>
          <Part at={[0, rf + 0.34, fz - 0.02]} size={[0.16, 0.05, 0.36]} {...paint} tilt={0.4} />
          <mesh position={[0, head[1] + 0.25, head[2] + 0.1]} rotation-x={-0.35}>
            <planeGeometry args={[0.34, 0.36]} />
            <meshStandardMaterial color="#1e293b" transparent opacity={0.45} side={THREE.DoubleSide} />
          </mesh>
        </>
      )}
      {s.kind === "dirt" && (
        <>
          <Part at={[0, rf * 2 + 0.06, fz + 0.04]} size={[0.14, 0.03, 0.5]} {...paint} tilt={0.15} />
          <Part at={[0, head[1] + 0.02, head[2] + 0.12]} size={[0.26, 0.24, 0.03]} colour="#f8fafc" tilt={-0.3} />
        </>
      )}
      {/* a touring bike's big fairing and screen, its top case and panniers; an adventure bike's aluminium panniers */}
      {touring && (
        <>
          <Part at={[0, head[1] - 0.02, head[2] + 0.12]} size={[0.74, 0.5, 0.5]} {...paint} />
          <mesh position={[0, head[1] + 0.34, head[2] + 0.02]} rotation-x={-0.45}>
            <planeGeometry args={[0.5, 0.36]} />
            <meshStandardMaterial color="#1e293b" transparent opacity={0.5} side={THREE.DoubleSide} />
          </mesh>
          <Part at={[0, seat + 0.18, rz + 0.18]} size={[0.5, 0.34, 0.4]} {...paint} />
        </>
      )}
      {s.panniers &&
        [-1, 1].map((x) => (
          <Part
            key={x}
            at={[x * (touring ? 0.3 : 0.27), s.r + 0.22, rz + 0.34]}
            size={[0.18, 0.32, 0.46]}
            colour={touring ? colour : "#c0c4cc"}
            metal={touring ? 0.45 : 0.85}
            rough={touring ? 0.3 : 0.25}
          />
        ))}
      {/* the exhaust: a can on the right, two (both sides, or stacked), high up (a scrambler's, a dirt bike's), or under the belly */}
      {(s.exhaust === "side" || s.exhaust === "twin") &&
        (s.exhaust === "twin" ? [-1, 1] : [1]).map((x) => (
          <mesh key={x} position={[x * 0.2, s.r + 0.16, -0.3 * s.wb]} rotation-x={Math.PI / 2 - 0.15}>
            <cylinderGeometry args={[0.055, 0.065, 0.46, 12]} />
            <meshStandardMaterial color={cruiser ? "#e5e7eb" : "#4b5563"} metalness={0.85} roughness={0.25} />
          </mesh>
        ))}
      {s.exhaust === "high" && (
        <mesh position={[0.18, seat - 0.08, -0.28 * s.wb]} rotation-x={Math.PI / 2 - 0.25}>
          <cylinderGeometry args={[0.05, 0.06, 0.5, 12]} />
          <meshStandardMaterial color="#9ca3af" metalness={0.85} roughness={0.25} />
        </mesh>
      )}
      {s.exhaust === "under" && <Part at={[0.04, 0.2, -0.02 * s.wb]} size={[0.26, 0.14, 0.34]} colour="#1f2937" metal={0.8} />}
      {/* headlights: round, two side by side, the Panigale's thin slits, an LED bar, the MT's "fox eyes", stacked */}
      <Headlights
        light={s.light}
        at={
          sport ? [0, head[1] - 0.08, head[2] + 0.42] : touring ? [0, head[1] - 0.04, head[2] + 0.38] : [0, head[1] - 0.06, head[2] + 0.1]
        }
        lamp={lamp}
      />
      {/* the tail light */}
      <Part at={[0, seat + 0.02, rz + (scooter ? 0.0 : 0.12)]} size={[0.12, 0.04, 0.03]} colour="#b91c1c" metal={0.2} />
    </group>
  );
}

function Headlights({ light, at, lamp }: { light: Light; at: [number, number, number]; lamp: THREE.Material }) {
  const [x, y, z] = at;
  if (light === "round")
    return (
      <group position={[x, y, z]}>
        <mesh rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.09, 0.08, 0.1, 16]} />
          <meshStandardMaterial color="#d1d5db" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0, 0.051]} material={lamp}>
          <circleGeometry args={[0.075, 16]} />
        </mesh>
      </group>
    );
  if (light === "slit")
    return (
      <group position={[x, y, z]}>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.11, 0.02, 0]} rotation-z={s * 0.3} material={lamp}>
            <boxGeometry args={[0.12, 0.022, 0.02]} />
          </mesh>
        ))}
      </group>
    );
  if (light === "bar")
    return (
      <mesh position={[x, y, z]} material={lamp}>
        <boxGeometry args={[0.22, 0.05, 0.03]} />
      </mesh>
    );
  if (light === "fox")
    return (
      <group position={[x, y, z]}>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.08, 0.05, 0]} rotation-z={s * -0.35} material={lamp}>
            <boxGeometry args={[0.08, 0.018, 0.02]} />
          </mesh>
        ))}
        <mesh position={[0, -0.03, 0]} material={lamp}>
          <boxGeometry args={[0.07, 0.06, 0.03]} />
        </mesh>
      </group>
    );
  if (light === "stack")
    return (
      <group position={[x, y, z]}>
        {[0.04, -0.04].map((dy) => (
          <mesh key={dy} position={[0, dy, 0]} material={lamp}>
            <boxGeometry args={[0.12, 0.05, 0.03]} />
          </mesh>
        ))}
      </group>
    );
  return (
    <group position={[x, y, z]}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.07, 0, 0]} material={lamp}>
          <boxGeometry args={[0.09, 0.05, 0.03]} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ the bicycle, the wheelchair ------------------------------------------------------------------ */

function Bicycle({ colour }: { colour: string }) {
  const r = 0.34;
  const fz = 0.52;
  const rz = -0.5;
  const crank: [number, number, number] = [0, 0.3, -0.02];
  const seatTop: [number, number, number] = [0, 0.86, -0.18];
  const head: [number, number, number] = [0, 0.82, 0.38];
  return (
    <group>
      <Wheel r={r} tw={0.04} rim="#9ca3af" spokes z={fz} />
      <Wheel r={r} tw={0.04} rim="#9ca3af" spokes z={rz} />
      {/* the diamond frame: top tube, down tube, seat tube, the stays back to the rear axle; the fork */}
      <Tube a={seatTop} b={head} r={0.018} colour={colour} />
      <Tube a={crank} b={head} r={0.02} colour={colour} />
      <Tube a={crank} b={[0, 0.82, -0.17]} r={0.018} colour={colour} />
      <Tube a={crank} b={[0, r, rz]} r={0.012} colour={colour} />
      <Tube a={[0, 0.8, -0.17]} b={[0, r, rz]} r={0.012} colour={colour} />
      <Tube a={head} b={[0, r, fz]} r={0.014} colour="#9ca3af" />
      {/* saddle, bars, the crank and pedals */}
      <Part at={[0, 0.9, -0.2]} size={[0.12, 0.05, 0.24]} colour="#111827" rough={0.9} metal={0} />
      <Tube a={[-0.25, 0.96, 0.34]} b={[0.25, 0.96, 0.34]} r={0.014} colour="#111827" />
      <Tube a={head} b={[0, 0.96, 0.34]} r={0.014} colour="#9ca3af" />
      <mesh position={crank} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.08, 0.08, 0.03, 14]} />
        <meshStandardMaterial color="#6b7280" metalness={0.8} />
      </mesh>
      {[-1, 1].map((x) => (
        <Part key={x} at={[x * 0.1, 0.3 + x * 0.1, -0.02]} size={[0.08, 0.02, 0.05]} colour="#111827" />
      ))}
    </group>
  );
}

function Wheelchair({ colour }: { colour: string }) {
  return (
    <group>
      {/* two big wheels either side (hand rims on them), two small casters in front */}
      {[-1, 1].map((x) => (
        <group key={x} position={[x * 0.32, 0, -0.05]}>
          <Wheel r={0.3} tw={0.04} rim="#9ca3af" spokes z={0} />
          <mesh position={[x * 0.03, 0.3, 0]} rotation-y={Math.PI / 2}>
            <torusGeometry args={[0.26, 0.01, 6, 24]} />
            <meshStandardMaterial color="#d1d5db" metalness={0.8} />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((x) => (
        <mesh key={x} position={[x * 0.2, 0.07, 0.32]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.07, 0.07, 0.04, 12]} />
          <meshStandardMaterial color="#111111" />
        </mesh>
      ))}
      {/* the frame, the seat, the backrest, the footrest, the push handles */}
      {[-1, 1].map((x) => (
        <group key={x}>
          <Tube a={[x * 0.22, 0.12, 0.32]} b={[x * 0.22, 0.5, 0.18]} r={0.015} colour="#9ca3af" />
          <Tube a={[x * 0.22, 0.5, 0.18]} b={[x * 0.22, 0.5, -0.22]} r={0.015} colour="#9ca3af" />
          <Tube a={[x * 0.22, 0.5, -0.22]} b={[x * 0.22, 0.98, -0.28]} r={0.015} colour="#9ca3af" />
          <Part at={[x * 0.22, 1.0, -0.33]} size={[0.04, 0.04, 0.1]} colour="#111827" />
        </group>
      ))}
      <Part at={[0, 0.5, -0.02]} size={[0.44, 0.06, 0.42]} colour={colour} metal={0.1} rough={0.7} />
      <Part at={[0, 0.74, -0.24]} size={[0.44, 0.42, 0.04]} colour={colour} metal={0.1} rough={0.7} tilt={-0.12} />
      <Part at={[0, 0.12, 0.4]} size={[0.3, 0.02, 0.12]} colour="#6b7280" metal={0.6} />
    </group>
  );
}
