"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import type { FaceId } from "@/lib/city/look";
import { faceMaterial } from "./faces";

/** The head's middle (m over the feet) and size, as Person draws it; the face a patch of a sphere just over its front. */
const HEAD_Y = 1.82;
const HEAD_R = 0.21;
/** The patch: across the front (radians round), from below the hairline down past the chin's top (from the crown). */
const ACROSS = 1.5;
const FROM = 1.36;
const DOWN = 0.82;

/**
 * A face on a person's head (its front: +z). `lift`: how far the body's bobbed or sunk this frame (m), when it's drawn
 * by a crowd (a person drawing themselves moves the face with their body already).
 */
export function FaceOnHead({ face, she, lift }: { face: FaceId; she?: boolean; lift?: MutableRefObject<{ m: THREE.Matrix4 }> }) {
  const g = useRef<THREE.Group>(null);
  const geo = useMemo(() => new THREE.SphereGeometry(HEAD_R + 0.004, 12, 8, Math.PI / 2 - ACROSS / 2, ACROSS, FROM, DOWN), []);
  // (drawn by a crowd: placed as its body is this frame, tipped and turned too)
  useFrame(() => {
    if (!lift || !g.current) return;
    g.current.matrix.copy(lift.current.m);
    g.current.matrixWorldNeedsUpdate = true;
  });
  return (
    <group ref={g} matrixAutoUpdate={!lift}>
      <mesh geometry={geo} material={faceMaterial(face)} position={[0, HEAD_Y, 0]} scale={she ? 0.94 : 1} />
    </group>
  );
}
