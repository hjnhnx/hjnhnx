"use client";

import { useFrame } from "@react-three/fiber";
import { createContext, useContext, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import * as THREE from "three";
import type { Look, Motion } from "./parts";
import { bodyMatrix, stepEmote } from "./emotes";
import { FaceOnHead } from "./Face";
import { Q } from "@/lib/city/quality";

// The town's people drawn together: each body part (a torso, a head, an arm…, in each of its shapes) is one instanced
// mesh for everyone who has it, coloured per person, its pose worked out every frame from each person's motion (the same
// walk, sit, jump and breath as Person). A person (CrowdMember) is then just an empty anchor where they stand; the
// crowd (Crowd, round them all) draws them. Anyone hidden (too far off) isn't drawn.

type Bone = "body" | "armL" | "armR" | "legL" | "legR";
type PartDef = {
  /** the shape's key: everyone with this key shares an instanced mesh */
  key: string;
  geo: () => THREE.BufferGeometry;
  bone: Bone;
  /** where on its bone, turned and scaled */
  local: THREE.Matrix4;
  colour: string;
  roughness: number;
  doubleSide?: boolean;
  striped?: boolean;
  shadow?: boolean;
};

const m4 = (x: number, y: number, z: number, s: [number, number, number] | number = 1, rotZ = 0) => {
  const sc = typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s);
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), rotZ),
    sc,
  );
};
// (the lighter look ("đồ họa nhẹ"): the crowd's rounded parts with fewer facets, 60% as many each way; too small on
// screen to tell)
const lod = (n: number, min: number) => (Q.high ? n : Math.max(min, Math.round(n * 0.6)));
const capsule = (r: number, l: number, cs: number, rs: number) => () => new THREE.CapsuleGeometry(r, l, lod(cs, 2), lod(rs, 6));
const sphere =
  (r: number, w: number, h: number, ...rest: number[]) =>
  () =>
    new THREE.SphereGeometry(r, lod(w, 6), lod(h, 4), ...rest);
const cyl =
  (a: number, b: number, h: number, seg: number, open = false) =>
  () =>
    new THREE.CylinderGeometry(a, b, h, lod(seg, 6), 1, open);

/** Every part a look has: the same shapes, sizes and places as Person draws. */
function partsOf(look: Look): PartDef[] {
  const skin = look.skin ?? "#e8b48a";
  const hair = look.hair ?? "#1f1a17";
  const she = look.body === "female";
  const crop = look.top === "crop";
  const bottom = look.bottom ?? "trousers";
  const bare = bottom === "miniskirt";
  const hairdo = look.hairdo ?? "short";
  const g = she ? "f" : "m";
  const out: PartDef[] = [];
  const add = (p: Omit<PartDef, "shadow"> & { shadow?: boolean }) => out.push({ shadow: true, ...p });
  if (crop) {
    add({
      key: `crop-${g}`,
      geo: capsule(she ? 0.21 : 0.23, 0.12, 6, 14),
      bone: "body",
      local: m4(0, 1.37, 0, she ? [0.78, 1, 0.6] : [1.12, 1, 0.68]),
      colour: look.shirt,
      roughness: 0.75,
    });
    add({
      key: `waist-${g}`,
      geo: capsule(0.2, 0.1, 6, 14),
      bone: "body",
      local: m4(0, 1.12, 0, she ? [0.66, 1, 0.52] : [1, 1, 0.62]),
      colour: skin,
      roughness: 0.6,
    });
  } else {
    add({
      key: `torso-${g}${look.stripes ? "-striped" : ""}`,
      geo: capsule(0.24, 0.36, 6, 14),
      bone: "body",
      local: m4(0, 1.24, 0, she ? [0.76, 0.96, 0.6] : [1.12, 1, 0.68]),
      colour: look.stripes ? "#ffffff" : look.shirt,
      roughness: 0.75,
      striped: !!look.stripes,
    });
  }
  // (a woman: a bust under the top, in its colour)
  if (she)
    for (const x of [-1, 1])
      add({
        key: "bust",
        geo: sphere(0.075, 12, 10),
        bone: "body",
        local: m4(x * 0.072, crop ? 1.39 : 1.37, crop ? 0.098 : 0.112, [1, 0.88, 0.8]),
        colour: look.stripes ? "#ffffff" : look.shirt,
        roughness: 0.75,
      });
  if (bottom === "trousers")
    add({
      key: "hips",
      geo: sphere(0.22, 16, 12),
      bone: "body",
      local: m4(0, 0.9, 0, [1.15, 0.7, 0.75]),
      colour: look.pants,
      roughness: 0.8,
    });
  else
    add({
      key: `skirt-${bare ? "short" : "long"}`,
      geo: cyl(0.16, bare ? 0.27 : 0.3, bare ? 0.3 : 0.42, 18, true),
      bone: "body",
      local: m4(0, bare ? 0.9 : 0.82, 0),
      colour: look.pants,
      roughness: 0.8,
      doubleSide: true,
    });
  add({
    key: `neck-${g}`,
    geo: cyl(she ? 0.055 : 0.07, she ? 0.065 : 0.08, 0.12, 10),
    bone: "body",
    local: m4(0, 1.6, 0),
    colour: skin,
    roughness: 0.6,
    shadow: false,
  });
  add({ key: "head", geo: sphere(0.21, 20, 16), bone: "body", local: m4(0, 1.82, 0, she ? 0.94 : 1), colour: skin, roughness: 0.6 });
  if (hairdo !== "none" && hairdo !== "bald")
    add({
      key: "hair",
      geo: sphere(0.222, 20, 10, 0, Math.PI * 2, 0, Math.PI / 1.9),
      bone: "body",
      local: m4(0, 1.86, -0.015, she ? 0.95 : 1),
      colour: hair,
      roughness: 0.9,
    });
  if (look.hat) {
    const hs = she ? 0.95 : 1;
    add({ key: "cap", geo: cyl(0.2, 0.225, 0.13, 18), bone: "body", local: m4(0, 1.96, 0, hs), colour: look.hat, roughness: 0.7 });
    add({
      key: "peak",
      geo: () => new THREE.BoxGeometry(0.3, 0.025, 0.16),
      bone: "body",
      local: m4(0, 1.96 - 0.05 * hs, 0.17 * hs, hs),
      colour: look.hat,
      roughness: 0.7,
    });
  }
  if (hairdo === "long")
    add({
      key: "long-hair",
      geo: capsule(0.18, 0.34, 6, 14),
      bone: "body",
      local: m4(0, 1.62, -0.1, [1.05, 1, 0.55]),
      colour: hair,
      roughness: 0.9,
    });
  if (hairdo === "braids")
    for (const side of [-1, 1]) {
      const base = m4(side * 0.18, 1.76, -0.07, 1, side * 0.12);
      for (let k = 0; k < 4; k++)
        add({
          key: `bead${k}`,
          geo: sphere(0.062 - k * 0.006, 10, 8),
          bone: "body",
          local: base.clone().multiply(m4(0, -k * 0.095, -k * 0.012)),
          colour: hair,
          roughness: 0.9,
        });
      add({
        key: "tie",
        geo: sphere(0.04, 8, 6),
        bone: "body",
        local: base.clone().multiply(m4(0, -0.37, -0.05)),
        colour: look.tie ?? "#f472b6",
        roughness: 0.5,
        shadow: false,
      });
      add({
        key: "tuft",
        geo: () => new THREE.ConeGeometry(0.045, 0.1, 8),
        bone: "body",
        local: base.clone().multiply(m4(0, -0.44, -0.055)),
        colour: hair,
        roughness: 0.9,
      });
    }
  // arms (each from its shoulder: the bone sits there), legs (from the hip)
  const sv = she ? "f" : crop ? "c" : "m";
  for (const bone of ["armL", "armR"] as const) {
    add({
      key: `shoulder-${sv}`,
      geo: sphere(she ? 0.072 : crop ? 0.095 : 0.09, 12, 10),
      bone,
      local: m4(0, 0, 0),
      colour: look.shirt,
      roughness: 0.75,
    });
    add({
      key: `arm-${sv}`,
      geo: capsule(she ? 0.054 : crop ? 0.064 : 0.072, 0.46, 5, 10),
      bone,
      local: m4(0, -0.3, 0),
      colour: crop ? skin : look.shirt,
      roughness: crop ? 0.6 : 0.75,
    });
    add({ key: `hand-${g}`, geo: sphere(she ? 0.062 : 0.075, 12, 10), bone, local: m4(0, -0.63, 0), colour: skin, roughness: 0.6 });
  }
  for (const bone of ["legL", "legR"] as const) {
    add({
      key: `leg-${g}`,
      geo: capsule(she ? 0.07 : 0.095, 0.58, 5, 10),
      bone,
      local: m4(0, -0.38, 0),
      colour: bare ? skin : look.pants,
      roughness: bare ? 0.6 : 0.8,
    });
    add({
      key: `shoe-${g}`,
      geo: sphere(0.11, 14, 10),
      bone,
      local: m4(0, -0.8, 0.05, she ? [0.8, 0.55, 1.35] : [1, 0.62, 1.55]),
      colour: bare ? "#f8fafc" : "#1a1a1a",
      roughness: 0.5,
    });
  }
  return out;
}

/** Where each bone hangs from the body (a look's): the shoulders and hips. */
function bonesOf(look: Look) {
  const she = look.body === "female";
  const shoulder = she ? 0.24 : 0.33;
  const sy = she ? 1.455 : 1.5;
  return {
    armL: new THREE.Vector3(-shoulder, sy, 0),
    armR: new THREE.Vector3(shoulder, sy, 0),
    legL: new THREE.Vector3(-0.13 * (she ? 0.8 : 1), 0.86, 0),
    legR: new THREE.Vector3(0.13 * (she ? 0.8 : 1), 0.86, 0),
  };
}

type Use = { member: Member; def: PartDef; colour: THREE.Color };
/** (`out`: where the crowd tells the member how far its body's bobbed or sunk this frame, for its face) */
type Member = {
  id: number;
  anchor: THREE.Object3D;
  motion: MutableRefObject<Motion>;
  look: Look;
  phase: number;
  step: number;
  out?: { m: THREE.Matrix4 };
};
type Registry = { add: (m: Omit<Member, "id" | "step">) => number; remove: (id: number) => void };
const CrowdContext = createContext<Registry | null>(null);

/** Is there a crowd to be drawn by (else draw yourself)? */
export const useCrowd = () => useContext(CrowdContext);

/** A person in the crowd: an empty anchor (its parent places and turns it), drawn by the Crowd round it. */
export function CrowdMember({ look, motion, phase = 0 }: { look: Look; motion: MutableRefObject<Motion>; phase?: number }) {
  const crowd = useContext(CrowdContext)!;
  const anchor = useRef<THREE.Group>(null);
  const lift = useRef({ m: new THREE.Matrix4() });
  useLayoutEffect(() => {
    const id = crowd.add({ anchor: anchor.current!, motion, look, phase, out: lift.current });
    return () => crowd.remove(id);
  }, [crowd, motion, look, phase]);
  // (its face, if it has one: drawn on its own, lifted with the body the crowd moves)
  return <group ref={anchor}>{look.face && <FaceOnHead face={look.face} she={look.body === "female"} lift={lift} />}</group>;
}

let stripeTex: THREE.CanvasTexture | null = null;
function stripes() {
  if (stripeTex) return stripeTex;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 8;
  const g = c.getContext("2d")!;
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? "#111" : "#f8fafc";
    g.fillRect(i * 8, 0, 8, 8);
  }
  stripeTex = new THREE.CanvasTexture(c);
  stripeTex.wrapS = THREE.RepeatWrapping;
  stripeTex.repeat.set(2, 1);
  return stripeTex;
}

/** The crowd: everyone inside it drawn by one instanced mesh a part shape. */
export function Crowd({ children }: { children: ReactNode }) {
  // who's in it: a list (state: the parts are laid out again when it changes) of member objects (each keeps its stride)
  const [list, setList] = useState<Member[]>([]);
  const nextId = useRef(1);
  const registry = useMemo<Registry>(
    () => ({
      add: (m) => {
        const id = nextId.current++;
        setList((l) => [...l, { ...m, id, step: m.phase }]);
        return id;
      },
      remove: (id) => setList((l) => l.filter((x) => x.id !== id)),
    }),
    [],
  );
  // the layout: for each part shape, who has it (and its colour, place)
  const layout = useMemo(() => {
    const byKey = new Map<string, { def: PartDef; uses: Use[] }>();
    for (const member of list)
      for (const def of partsOf(member.look)) {
        const e = byKey.get(def.key) ?? { def, uses: [] };
        e.uses.push({ member, def, colour: new THREE.Color(def.colour) });
        byKey.set(def.key, e);
      }
    return [...byKey.values()];
  }, [list]);
  return (
    <CrowdContext.Provider value={registry}>
      {children}
      {/* (the poses first: the parts placed after, the same frame) */}
      <CrowdPose members={list} />
      {layout.map((e) => (
        <CrowdPart key={`${e.def.key}-${e.uses.length}-${list.length}`} entry={e} />
      ))}
    </CrowdContext.Provider>
  );
}

/** Each person's bones this frame (shared by all their parts): kept per member, worked out once a frame. */
const poses = new WeakMap<
  Member,
  { body: THREE.Matrix4; armL: THREE.Matrix4; armR: THREE.Matrix4; legL: THREE.Matrix4; legR: THREE.Matrix4; shown: boolean }
>();

/** Works out every member's pose each frame (before the parts are placed: it comes first in the crowd's frame). */
function CrowdPose({ members }: { members: Member[] }) {
  const tmp = useMemo(
    () => ({
      q: new THREE.Quaternion(),
      x: new THREE.Vector3(1, 0, 0),
      m: new THREE.Matrix4(),
      t: new THREE.Matrix4(),
      b: new THREE.Matrix4(),
    }),
    [],
  );
  useFrame((st, dt) => {
    for (const mb of members) {
      let p = poses.get(mb);
      if (!p) {
        p = {
          body: new THREE.Matrix4(),
          armL: new THREE.Matrix4(),
          armR: new THREE.Matrix4(),
          legL: new THREE.Matrix4(),
          legR: new THREE.Matrix4(),
          shown: true,
        };
        poses.set(mb, p);
      }
      // (hidden: the anchor or anything above it)
      let shown = true;
      for (let o: THREE.Object3D | null = mb.anchor; o; o = o.parent) if (!o.visible) shown = false;
      p.shown = shown;
      if (!shown) continue;
      mb.anchor.updateWorldMatrix(true, false);
      const mo = mb.motion.current;
      const v = mo.speed;
      mb.step += dt * (v > 0.05 ? 4 + v * 1.6 : 0);
      const swing = v > 0.05 ? Math.min(0.9, 0.35 + v * 0.12) : 0;
      const s = Math.sin(mb.step) * swing;
      const up = (mo.air ?? 0) > 0.05;
      // (a move going on: its pose, over everything else)
      const pose = mo.pose ?? stepEmote(mo, dt);
      let aL: number, aR: number, lL: number, lR: number, y: number;
      let zs = [0, 0, 0, 0];
      if (pose) {
        [aL, aR, lL, lR] = [pose.aL[0], pose.aR[0], pose.lL[0], pose.lR[0]];
        zs = [-pose.aL[1], pose.aR[1], -pose.lL[1], pose.lR[1]];
        y = 0;
      } else if (mo.sit) [aL, aR, lL, lR, y] = [-0.55, -0.55, -1.45, -1.45, -0.31];
      else {
        aL = up ? -2.5 : s;
        aR = up ? -2.5 : -s;
        lL = up ? -0.9 : -s;
        lR = up ? 0.25 : s;
        y = v > 0.05 ? Math.abs(Math.cos(mb.step)) * 0.06 : Math.sin(st.clock.elapsedTime * 1.6 + mb.phase) * 0.012;
      }
      bodyMatrix(tmp.b, pose, y);
      if (mb.out) mb.out.m.copy(tmp.b);
      p.body.copy(mb.anchor.matrixWorld).multiply(tmp.b);
      const b = bonesOf(mb.look);
      const bone = (out: THREE.Matrix4, at: THREE.Vector3, angle: number, spread: number) => {
        out.copy(p!.body).multiply(tmp.t.makeTranslation(at.x, at.y, at.z));
        if (spread) out.multiply(tmp.m.makeRotationZ(spread));
        return out.multiply(tmp.m.makeRotationX(angle));
      };
      bone(p.armL, b.armL, aL, zs[0]);
      bone(p.armR, b.armR, aR, zs[1]);
      bone(p.legL, b.legL, lL, zs[2]);
      bone(p.legR, b.legR, lR, zs[3]);
    }
  });
  return null;
}

/** One part shape, for everyone who has it: placed each frame on each (shown) member's bone. */
function CrowdPart({ entry }: { entry: { def: PartDef; uses: Use[] } }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => entry.def.geo(), [entry.def]);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#ffffff",
        roughness: entry.def.roughness,
        side: entry.def.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
        map: entry.def.striped ? stripes() : null,
      }),
    [entry.def],
  );
  useLayoutEffect(() => {
    entry.uses.forEach((u, i) => ref.current!.setColorAt(i, u.colour));
    if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
  }, [entry]);
  const m = useMemo(() => new THREE.Matrix4(), []);
  useFrame(() => {
    const im = ref.current;
    if (!im) return;
    let n = 0;
    for (const u of entry.uses) {
      const p = poses.get(u.member);
      if (!p || !p.shown) continue;
      im.setMatrixAt(n, m.copy(p[u.def.bone]).multiply(u.def.local));
      im.setColorAt(n, u.colour);
      n++;
    }
    im.count = n;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, mat, entry.uses.length]} castShadow={entry.def.shadow} frustumCulled={false} />;
}
