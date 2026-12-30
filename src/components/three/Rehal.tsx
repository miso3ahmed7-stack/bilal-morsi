"use client";

import { use, useMemo } from "react";
import * as THREE from "three";
import { THETA } from "./bookMath";
import { coreTextures } from "./textures";

const UP = 1.28; // arm above the hinge
const DOWN = 1.5; // leg below it
const HALF = 0.78;
const THICK = 0.075;
const BEVEL = 0.012;

export const HINGE_Y = DOWN * Math.sin(THETA) + 0.03;

function star(cx: number, cy: number, r: number) {
  const p = new THREE.Path();
  for (let k = 0; k <= 16; k++) {
    const a = -(k * Math.PI) / 8;
    const rr = k % 2 ? r * 0.72 : r;
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (k) p.lineTo(x, y);
    else p.moveTo(x, y);
  }
  return p;
}

/** One board: x runs from the feet to the top of the arm, y is its width. */
function boardShape() {
  const s = new THREE.Shape();
  s.moveTo(-DOWN, -HALF);
  s.lineTo(UP - 0.18, -HALF);
  // Ogee crest
  s.bezierCurveTo(UP - 0.02, -HALF, UP - 0.1, -HALF * 0.55, UP - 0.02, -HALF * 0.42);
  s.bezierCurveTo(UP + 0.04, -HALF * 0.28, UP + 0.02, -0.08, UP + 0.12, 0);
  s.bezierCurveTo(UP + 0.02, 0.08, UP + 0.04, HALF * 0.28, UP - 0.02, HALF * 0.42);
  s.bezierCurveTo(UP - 0.1, HALF * 0.55, UP - 0.02, HALF, UP - 0.18, HALF);
  s.lineTo(-DOWN, HALF);
  s.lineTo(-DOWN, HALF * 0.6);
  // Pointed arch between the two feet
  s.bezierCurveTo(-DOWN + 0.42, HALF * 0.58, -DOWN + 0.44, 0.16, -DOWN + 0.62, 0);
  s.bezierCurveTo(-DOWN + 0.44, -0.16, -DOWN + 0.42, -HALF * 0.58, -DOWN, -HALF * 0.6);
  s.closePath();

  const holes: THREE.Path[] = [star(-0.52, 0, 0.17)];
  for (const y of [-0.42, 0.42]) holes.push(star(-0.52, y, 0.15), star(-0.86, y * 1.18, 0.1));
  for (const y of [-0.21, 0.21]) holes.push(star(-0.34, y, 0.06), star(-0.7, y, 0.06));
  s.holes.push(...holes);
  return s;
}

export function Rehal() {
  const { wood } = use(coreTextures());
  const { right, left } = useMemo(() => {
    const make = (above: boolean) => {
      const g = new THREE.ExtrudeGeometry(boardShape(), {
        depth: THICK - BEVEL * 2,
        bevelEnabled: true,
        bevelSize: BEVEL,
        bevelOffset: -BEVEL,
        bevelThickness: BEVEL,
        bevelSegments: 3,
        curveSegments: 18,
      });
      g.rotateX(-Math.PI / 2);
      // The face that carries the book sits exactly on the hinge plane.
      g.translate(0, above ? BEVEL : -THICK + BEVEL, 0);
      return g;
    };
    return { right: make(false), left: make(true) };
  }, []);
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: wood.map,
        color: "#b8a698",
        bumpMap: wood.bump,
        bumpScale: 1.2,
        roughness: 0.62,
        clearcoat: 0.12,
        clearcoatRoughness: 0.4,
      }),
    [wood],
  );
  return (
    <group position={[0, HINGE_Y, 0]}>
      <mesh geometry={right} material={mat} rotation-z={THETA} castShadow receiveShadow />
      <mesh geometry={left} material={mat} rotation-z={Math.PI - THETA} castShadow receiveShadow />
    </group>
  );
}
