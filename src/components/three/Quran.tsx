"use client";

import { use, useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { spreads } from "@/config/memorial";
import { stage, useStage } from "@/store/stage";
import { COVER, H, SEG, W, arc, leafCurve, pose, surface, type Side, type V2 } from "./bookMath";
import { coreTextures, pageTexture } from "./textures";

const LEAVES = 4;
const TURN = 1.7; // seconds for one leaf
const STAGGER = 0.16;

/* A ribbon is a curve in x/y extruded along z. Its normals follow the triangle winding,
   which is what three.js expects when it flips them for double-sided materials. */
function ribbon(segments: number, flipU: boolean) {
  const g = new THREE.BufferGeometry();
  const n = segments + 1;
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3));
  const uv = new Float32Array(n * 2 * 2);
  const idx: number[] = [];
  for (let i = 0; i < n; i++) {
    const s = i / segments;
    uv.set([flipU ? 1 - s : s, 1, flipU ? 1 - s : s, 0], i * 4);
    if (i < segments) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** The outer edge of the leaves: its hairlines must run along the book, not across it. */
function foreEdge() {
  const g = ribbon(1, false);
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 1, 1, 1, 0, 0, 1, 0]), 2));
  return g;
}

function setRibbon(g: THREE.BufferGeometry, a: V2[], half: number, zA = -half, zB = half, b: V2[] = a) {
  const p = g.attributes.position as THREE.BufferAttribute;
  const n = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < a.length; i++) {
    p.setXYZ(i * 2, a[i][0], a[i][1], zA);
    p.setXYZ(i * 2 + 1, b[i][0], b[i][1], zB);
    const q = a[Math.max(0, i - 1)];
    const r = a[Math.min(a.length - 1, i + 1)];
    const dx = r[0] - q[0];
    const dy = r[1] - q[1];
    const l = Math.hypot(dx, dy) || 1;
    n.setXYZ(i * 2, (-dy / l), (dx / l), 0);
    n.setXYZ(i * 2 + 1, (-dy / l), (dx / l), 0);
  }
  p.needsUpdate = true;
  n.needsUpdate = true;
}

function setWall(g: THREE.BufferGeometry, top: V2[], bottom: V2[], z: number, facing: 1 | -1) {
  setRibbon(g, top, 0, z, z, bottom);
  const n = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0, facing);
}

const smooth = (x: number) => x * x * (3 - 2 * x);
const clamp = (x: number) => Math.min(1, Math.max(0, x));

export function Quran() {
  const { cover, edges, right: firstRight, left: firstLeft } = use(coreTextures());
  const gl = useThree((s) => s.gl);
  const drawn = useRef("");

  const mats = useMemo(() => {
    const leather = new THREE.MeshStandardMaterial({
      map: cover.map,
      roughnessMap: cover.orm,
      metalnessMap: cover.orm,
      metalness: 1,
      roughness: 1,
      bumpMap: cover.bump,
      bumpScale: 1.6,
    });
    const plain = new THREE.MeshStandardMaterial({ color: "#05241a", roughness: 0.6, side: THREE.DoubleSide });
    const edge = new THREE.MeshStandardMaterial({ map: edges, color: "#a98d68", roughness: 0.6, metalness: 0.25, side: THREE.DoubleSide });
    // Half of a page is lit by the scene and half shines by itself, so no light can wash out the text.
    const page = (map: THREE.Texture) =>
      new THREE.MeshStandardMaterial({
        map,
        color: "#8d8d8d",
        emissive: "#ffffff",
        emissiveMap: map,
        emissiveIntensity: 0.42,
        roughness: 1,
        envMapIntensity: 0.4,
        side: THREE.DoubleSide,
      });
    return {
      cover: [plain, plain, leather, plain, plain, plain],
      plain,
      edge,
      left: page(firstLeft),
      right: page(firstRight),
      leaves: Array.from({ length: LEAVES }, () => {
        const front = page(firstLeft);
        const back = page(firstRight);
        // A leaf lying on the left shows the underside of its winding.
        front.side = THREE.BackSide;
        back.side = THREE.FrontSide;
        return { front, back };
      }),
    };
  }, [cover, edges, firstLeft, firstRight]);

  const geo = useMemo(() => {
    const leaf = Array.from({ length: LEAVES }, () => {
      const front = ribbon(SEG, true);
      const back = ribbon(SEG, false);
      return { front, back };
    });
    return {
      left: ribbon(SEG, true),
      right: ribbon(SEG, false),
      walls: Array.from({ length: 4 }, () => ribbon(SEG, false)),
      fore: [foreEdge(), foreEdge()],
      spine: ribbon(10, false),
      cover: new THREE.BoxGeometry(W + 0.05, COVER, H + 0.1),
      leaf,
    };
  }, []);

  const rightCover = useRef<THREE.Mesh>(null);
  const leftCover = useRef<THREE.Mesh>(null);
  const leafRefs = useRef<(THREE.Group | null)[]>([]);

  const state = useRef({ open: 0, shown: 0, read: spreads[0].right / 604, turn: null as null | { to: number; dir: 1 | -1; time: number }, busy: false });

  // Fetch the other places in the Mushaf quietly, and hand each to the graphics card on its own.
  useEffect(() => {
    let gone = false;
    (async () => {
      for (const n of spreads.slice(1).flatMap((s) => [s.right, s.right + 1])) {
        await new Promise((ok) => setTimeout(ok, 1200));
        if (gone) return;
        gl.initTexture(await pageTexture(n));
      }
    })().catch(() => {});
    return () => {
      gone = true;
    };
  }, [gl]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = state.current;
    const { bookOpen, spread, motion } = useStage.getState();
    const calm = motion === "calm";

    // How far open the book should be: the visitor's choice wins over the scroll.
    let target = stage.inFinale
      ? 1 - smooth(clamp((stage.finale - 0.15) / 0.5))
      : smooth(clamp((stage.hero - 0.26) / 0.34));
    if (bookOpen !== null) target = bookOpen ? 1 : 0;
    s.open = calm ? target : THREE.MathUtils.damp(s.open, target, 7, dt);
    if (Math.abs(s.open - target) < 0.0004) s.open = target;

    // Begin a page turn when another place in the Mushaf was asked for.
    if (!s.turn && !s.busy && spread !== s.shown) {
      s.busy = true;
      const to = spread;
      const from = s.shown;
      const dir = to > from ? 1 : -1;
      Promise.all([
        pageTexture(spreads[from].right),
        pageTexture(spreads[from].right + 1),
        pageTexture(spreads[to].right),
        pageTexture(spreads[to].right + 1),
      ])
        .then(([oldR, oldL, newR, newL]) => {
          mats.leaves.forEach((m, i) => {
            const first = i === 0;
            const last = i === LEAVES - 1;
            if (dir === 1) {
              m.front.map = m.front.emissiveMap = first ? oldL : newL;
              m.back.map = m.back.emissiveMap = last ? newR : oldR;
            } else {
              m.front.map = m.front.emissiveMap = last ? newL : oldL;
              m.back.map = m.back.emissiveMap = first ? oldR : newR;
            }
          });
          if (dir === 1) mats.left.map = mats.left.emissiveMap = newL;
          else mats.right.map = mats.right.emissiveMap = newR;
          s.turn = { to, dir, time: calm || s.open < 0.5 ? 99 : 0 };
          s.busy = false;
        })
        .catch(() => {
          s.busy = false;
          useStage.getState().setSpread(from);
        });
    }

    if (s.turn) {
      s.turn.time += dt;
      const total = TURN + STAGGER * (LEAVES - 1);
      const goal = spreads[s.turn.to].right / 604;
      s.read = THREE.MathUtils.damp(s.read, goal, 3, dt);
      if (s.turn.time >= total) {
        const { to } = s.turn;
        s.turn = null;
        s.shown = to;
        s.busy = true;
        Promise.all([pageTexture(spreads[to].right), pageTexture(spreads[to].right + 1)]).then(([r, l]) => {
          mats.right.map = mats.right.emissiveMap = r;
          mats.left.map = mats.left.emissiveMap = l;
          s.busy = false;
        });
      }
    } else {
      const goal = spreads[s.shown].right / 604;
      s.read = calm ? goal : THREE.MathUtils.damp(s.read, goal, 4, dt);
    }

    // A book at rest costs nothing: no new geometry and no new shadow.
    const now = `${s.open.toFixed(5)} ${s.read.toFixed(5)} ${s.turn?.time ?? ""}`;
    if (now === drawn.current) return;
    drawn.current = now;
    gl.shadowMap.needsUpdate = true;

    /* ---- write the geometry ---- */
    const p = pose(s.open, s.read);
    const L = surface(p, p.left);
    const R = surface(p, p.right);
    const half = H / 2;
    setRibbon(geo.left, L, half);
    setRibbon(geo.right, R, half);
    const floor = (side: Side, curve: V2[]) =>
      arc(curve).map((k): V2 => [side.base[0] + side.u[0] * W * k, side.base[1] + side.u[1] * W * k]);
    const fl = floor(p.left, L);
    const fr = floor(p.right, R);
    setWall(geo.walls[0], L, fl, half, -1);
    setWall(geo.walls[1], L, fl, -half, -1);
    setWall(geo.walls[2], R, fr, half, 1);
    setWall(geo.walls[3], R, fr, -half, 1);
    setRibbon(geo.fore[0], [L[SEG], fl[SEG]], half);
    setRibbon(geo.fore[1], [R[SEG], fr[SEG]], half);

    const placeCover = (mesh: THREE.Mesh | null, side: Side) => {
      if (!mesh) return;
      const mid = W / 2 + 0.03;
      mesh.position.set(
        side.base[0] + side.u[0] * mid - (side.n[0] * COVER) / 2,
        side.base[1] + side.u[1] * mid - (side.n[1] * COVER) / 2,
        0,
      );
    };
    placeCover(leftCover.current, p.left);
    placeCover(rightCover.current, p.right);
    if (leftCover.current) leftCover.current.rotation.z = Math.atan2(p.left.u[1], p.left.u[0]);
    // The tooled face of the box is +y, which must look outward (away from the leaves).
    if (rightCover.current) rightCover.current.rotation.z = Math.atan2(p.right.u[1], p.right.u[0]) + Math.PI;

    const a: V2 = [-p.left.n[0] * COVER, -p.left.n[1] * COVER];
    const b: V2 = [p.right.base[0] - p.right.n[0] * COVER, p.right.base[1] - p.right.n[1] * COVER];
    const out = 0.11 * (1 - s.open);
    const cx = (a[0] + b[0]) / 2 - p.left.u[0] * out;
    const cy = (a[1] + b[1]) / 2 - p.left.u[1] * out;
    const spine: V2[] = Array.from({ length: 11 }, (_, i) => {
      const k = i / 10;
      const q = 1 - k;
      return [q * q * a[0] + 2 * q * k * cx + k * k * b[0], q * q * a[1] + 2 * q * k * cy + k * k * b[1]];
    });
    setRibbon(geo.spine, spine, half + 0.05);

    leafRefs.current.forEach((g, i) => {
      if (!g) return;
      const raw = s.turn ? (s.turn.time - i * STAGGER) / TURN : 0;
      g.visible = !!s.turn && s.open > 0.5;
      if (!g.visible || !s.turn) return;
      const k = clamp(raw);
      const progress = s.turn.dir === 1 ? k : 1 - k;
      // Stack order swaps as the leaves cross over.
      const order = s.turn.dir === 1 ? (k < 0.5 ? LEAVES - i : i + 1) : k < 0.5 ? LEAVES - i : i + 1;
      const curve = leafCurve(L, R, progress, 0.0025 * order);
      setRibbon(geo.leaf[i].front, curve, half);
      setRibbon(geo.leaf[i].back, curve, half);
    });
  });

  const common = { castShadow: true, receiveShadow: true, frustumCulled: false } as const;
  return (
    <group>
      <mesh ref={leftCover} geometry={geo.cover} material={mats.cover} {...common} />
      <mesh ref={rightCover} geometry={geo.cover} material={mats.cover} {...common} />
      <mesh geometry={geo.spine} material={mats.plain} {...common} />
      <mesh geometry={geo.left} material={mats.left} {...common} />
      <mesh geometry={geo.right} material={mats.right} {...common} />
      {geo.walls.map((g, i) => (
        <mesh key={i} geometry={g} material={mats.edge} {...common} />
      ))}
      {geo.fore.map((g, i) => (
        <mesh key={i} geometry={g} material={mats.edge} {...common} />
      ))}
      {geo.leaf.map((g, i) => (
        <group key={i} visible={false} ref={(el) => void (leafRefs.current[i] = el)}>
          <mesh geometry={g.front} material={mats.leaves[i].front} {...common} />
          <mesh geometry={g.back} material={mats.leaves[i].back} {...common} />
        </group>
      ))}
    </group>
  );
}
