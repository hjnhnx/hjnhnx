// The faces a player can wear: a few strokes each, drawn on a canvas (for the head's front, and the picker's buttons).

import * as THREE from "three";
import type { FaceId } from "@/lib/city/look";

const INK = "#1a1110";

/** Draws face `id` filling a `s`×`s` square at (0, 0): the eyes in its upper part, the mouth lower. */
export function drawFace(g: CanvasRenderingContext2D, id: FaceId, s: number) {
  const u = s / 100;
  g.save();
  g.scale(u, u);
  g.lineCap = "round";
  g.lineJoin = "round";
  g.strokeStyle = INK;
  g.fillStyle = INK;
  g.lineWidth = 5;
  const dot = (x: number, y: number, r = 6) => {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  const line = (pts: [number, number][]) => {
    g.beginPath();
    pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };
  const arc = (x: number, y: number, r: number, a0: number, a1: number) => {
    g.beginPath();
    g.arc(x, y, r, a0, a1);
    g.stroke();
  };
  switch (id) {
    case "plain":
      dot(32, 36);
      dot(68, 36);
      line([
        [36, 70],
        [64, 70],
      ]);
      break;
    case "smile":
      arc(32, 40, 9, Math.PI * 1.15, Math.PI * 1.85);
      arc(68, 40, 9, Math.PI * 1.15, Math.PI * 1.85);
      g.beginPath();
      g.moveTo(28, 60);
      g.quadraticCurveTo(50, 92, 72, 60);
      g.closePath();
      g.fill();
      break;
    case "cool":
      // the shades: two dark lenses on a bar
      g.fillRect(16, 28, 30, 16);
      g.fillRect(54, 28, 30, 16);
      line([
        [12, 32],
        [88, 32],
      ]);
      g.beginPath();
      g.moveTo(40, 72);
      g.quadraticCurveTo(56, 78, 66, 66);
      g.stroke();
      break;
    case "sleepy":
      arc(32, 34, 9, Math.PI * 0.15, Math.PI * 0.85);
      arc(68, 34, 9, Math.PI * 0.15, Math.PI * 0.85);
      g.lineWidth = 4;
      g.beginPath();
      g.ellipse(50, 72, 6, 8, 0, 0, Math.PI * 2);
      g.stroke();
      g.font = "bold 16px sans-serif";
      g.fillText("z", 80, 22);
      g.font = "bold 11px sans-serif";
      g.fillText("z", 90, 10);
      break;
    case "angry":
      line([
        [20, 22],
        [42, 32],
      ]);
      line([
        [80, 22],
        [58, 32],
      ]);
      dot(33, 40, 5);
      dot(67, 40, 5);
      g.beginPath();
      g.moveTo(34, 76);
      g.quadraticCurveTo(50, 62, 66, 76);
      g.stroke();
      break;
    case "crazy":
      // one eye wide, one squeezed; the tongue out
      g.lineWidth = 4;
      g.beginPath();
      g.arc(32, 36, 11, 0, Math.PI * 2);
      g.stroke();
      dot(34, 38, 4);
      line([
        [60, 38],
        [76, 32],
      ]);
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(30, 64);
      g.quadraticCurveTo(50, 80, 70, 64);
      g.stroke();
      g.fillStyle = "#f472b6";
      g.beginPath();
      g.ellipse(56, 80, 9, 11, 0.2, 0, Math.PI * 2);
      g.fill();
      break;
    case "smirk":
      // half-shut eyes, the mouth up on one side
      line([
        [22, 38],
        [42, 38],
      ]);
      line([
        [58, 38],
        [78, 38],
      ]);
      dot(36, 42, 4);
      dot(72, 42, 4);
      g.beginPath();
      g.moveTo(34, 72);
      g.quadraticCurveTo(54, 74, 68, 62);
      g.stroke();
      break;
    case "cry":
      arc(32, 34, 9, Math.PI * 0.15, Math.PI * 0.85);
      arc(68, 34, 9, Math.PI * 0.15, Math.PI * 0.85);
      // the tears, streaming
      g.strokeStyle = "#38bdf8";
      g.lineWidth = 6;
      line([
        [28, 44],
        [26, 70],
      ]);
      line([
        [72, 44],
        [74, 70],
      ]);
      g.strokeStyle = INK;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(34, 76);
      g.quadraticCurveTo(42, 66, 50, 74);
      g.quadraticCurveTo(58, 66, 66, 76);
      g.stroke();
      break;
  }
  g.restore();
}

/** Face `id` as a texture for the head's front (drawn once; the strokes on a clear ground). */
const textures = new Map<FaceId, THREE.CanvasTexture>();
export function faceTexture(id: FaceId) {
  let t = textures.get(id);
  if (!t) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    drawFace(c.getContext("2d")!, id, 128);
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    textures.set(id, t);
  }
  return t;
}

/** The material for face `id` (one for everyone wearing it). */
const materials = new Map<FaceId, THREE.MeshStandardMaterial>();
export function faceMaterial(id: FaceId) {
  let m = materials.get(id);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ map: faceTexture(id), transparent: true, alphaTest: 0.35, roughness: 0.7, depthWrite: false });
    materials.set(id, m);
  }
  return m;
}
