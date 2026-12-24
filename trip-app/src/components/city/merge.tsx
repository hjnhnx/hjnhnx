"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Fewer draw calls: once a still part of the town is built, its meshes that look the same (the same kind of material,
// colour, roughness…) are merged into one mesh each, and the originals hidden. Glowing or see-through materials (their
// glow or opacity changes) only merge the meshes that share that very material. Left as they are: instanced meshes,
// points, sprites, and any look only one mesh has. Only for parts that never move: a merged mesh stays where it was built.

/** A material's look, as a key: meshes with the same key are drawn with the same (first) material. Null: not merged. */
function lookKey(m: THREE.Material): string | null {
  const s = m as THREE.MeshStandardMaterial;
  if (m.transparent || m.blending !== THREE.NormalBlending || m.userData.noMerge) return null;
  if (s.emissive && (s.emissive.getHex() !== 0 || s.emissiveIntensity > 0) && s.emissive.getHex() !== 0) return null;
  if (s.alphaMap || s.envMap || s.lightMap) return null;
  const parts = [
    m.type,
    s.color?.getHexString() ?? "",
    s.roughness ?? "",
    s.metalness ?? "",
    s.flatShading ? 1 : 0,
    m.side,
    s.map ? s.map.uuid : "",
    m.vertexColors ? 1 : 0,
    m.toneMapped ? 1 : 0,
    m.depthWrite ? 1 : 0,
  ];
  return parts.join("|");
}

/** A mesh's geometry in the root's space, with the same attributes as all the others: position, normal, uv (and, for a
 *  material coloured by its vertices, their colours). */
function prepared(mesh: THREE.Mesh, toRoot: THREE.Matrix4) {
  let g = mesh.geometry.clone();
  if (g.index) g = g.toNonIndexed();
  const coloured = (mesh.material as THREE.Material).vertexColors;
  const keep = coloured ? ["position", "normal", "uv", "color"] : ["position", "normal", "uv"];
  for (const name of Object.keys(g.attributes)) if (!keep.includes(name)) g.deleteAttribute(name);
  if (coloured && !g.attributes.color) {
    const n = g.attributes.position.count;
    g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  } else if (coloured && g.attributes.color.itemSize === 4) {
    // (colours with alpha: kept to rgb, as the others)
    const c = g.attributes.color;
    const rgb = new Float32Array(c.count * 3);
    for (let i = 0; i < c.count; i++) rgb.set([c.getX(i), c.getY(i), c.getZ(i)], i * 3);
    g.setAttribute("color", new THREE.Float32BufferAttribute(rgb, 3));
  }
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((g.attributes.position.count || 0) * 2), 2));
  g.morphAttributes = {};
  g.clearGroups();
  g.applyMatrix4(toRoot);
  return g;
}

/** Merge what can be merged under `root` (see above). Returns the merged meshes added, and the originals hidden. */
export function mergeStill(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map<string, { mat: THREE.Material; meshes: THREE.Mesh[] }>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || m.userData.merged || m.userData.noMerge) return;
    if (Array.isArray(m.material) || !m.geometry?.attributes?.position) return;
    // (hidden, or under something hidden or marked to stay apart (it moves): left alone)
    for (let p: THREE.Object3D | null = m; p && p !== root; p = p.parent) if (!p.visible || p.userData.noMerge) return;
    // (a glowing or see-through one: merged only with meshes sharing that very material, so its night glow or fading
    // still reaches them all)
    const key = lookKey(m.material) ?? `same:${m.material.uuid}`;
    const k = `${key}|${m.castShadow ? 1 : 0}${m.receiveShadow ? 1 : 0}`;
    const g = groups.get(k) ?? { mat: m.material, meshes: [] };
    g.meshes.push(m);
    groups.set(k, g);
  });
  const added: THREE.Mesh[] = [];
  const hidden: THREE.Mesh[] = [];
  for (const { mat, meshes } of groups.values()) {
    if (meshes.length < 2) continue;
    const m4 = new THREE.Matrix4();
    const geos = meshes.map((m) => prepared(m, m4.multiplyMatrices(toRoot, m.matrixWorld)));
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = meshes[0].castShadow;
    mesh.receiveShadow = meshes[0].receiveShadow;
    mesh.userData.merged = true;
    root.add(mesh);
    added.push(mesh);
    for (const m of meshes) {
      m.visible = false;
      hidden.push(m);
    }
  }
  return { added, hidden };
}

/**
 * A still part of the town, merged once built (see above). Give it a `version` that changes whenever its content does
 * (it's merged again then; or remount it with a key).
 */
export function Still({ children, version = "" }: { children: ReactNode; version?: string }) {
  const g = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    if (!g.current) return;
    const { added, hidden } = mergeStill(g.current);
    return () => {
      for (const m of added) {
        m.parent?.remove(m);
        m.geometry.dispose();
      }
      for (const m of hidden) m.visible = true;
    };
  }, [version]);
  return <group ref={g}>{children}</group>;
}
