"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

/** The day's apples in the pine forest, those not yet picked (by me): a red apple each, a stalk and a leaf, bobbing a little. */
export function Apples({ spots, got }: { spots: { x: number; z: number }[]; got: number[] }) {
  const g = useRef<THREE.Group>(null);
  useFrame((st) => {
    const t = st.clock.elapsedTime;
    g.current?.children.forEach((c, i) => {
      c.position.y = 0.22 + Math.sin(t * 2 + i) * 0.04;
      c.rotation.y = t * 0.8 + i;
    });
  });
  return (
    <group ref={g}>
      {spots.map((p, i) =>
        got.includes(i) ? null : (
          <group key={i} position={[p.x, 0.22, p.z]}>
            <mesh castShadow>
              <sphereGeometry args={[0.18, 14, 12]} />
              <meshStandardMaterial color="#dc2626" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.012, 0.016, 0.1, 5]} />
              <meshStandardMaterial color="#5b3a1a" />
            </mesh>
            <mesh position={[0.06, 0.23, 0]} rotation-z={-0.8} scale={[1, 0.45, 0.2]}>
              <sphereGeometry args={[0.06, 8, 6]} />
              <meshStandardMaterial color="#16a34a" />
            </mesh>
          </group>
        ),
      )}
    </group>
  );
}
