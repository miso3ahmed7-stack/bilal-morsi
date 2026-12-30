"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { stage, useStage } from "@/store/stage";
import { COVER, THETA } from "./bookMath";
import { Dust, LIGHT, LightShaft } from "./Atmosphere";
import { Quran } from "./Quran";
import { HINGE_Y, Rehal } from "./Rehal";

/** az/el in degrees; tx is where the camera looks along the book; x/y move the subject on screen. */
type Shot = { az: number; el: number; dist: number; tx: number; ty: number; x: number; y: number };

const WIDE: Record<string, Shot> = {
  poster: { az: 24, el: 40, dist: 9.2, tx: 0, ty: 0.8, x: -0.24, y: 0.05 },
  reading: { az: 0, el: 66, dist: 5.5, tx: 0, ty: 1.05, x: 0, y: -0.015 },
  finaleStart: { az: -10, el: 50, dist: 8, tx: 0, ty: 1, x: -0.23, y: 0.04 },
  finaleEnd: { az: 24, el: 38, dist: 9, tx: 0, ty: 0.8, x: -0.23, y: 0.03 },
};
/* On a phone the open Mushaf fills the screen with one page at a time. */
const TALL: Record<string, Shot> = {
  poster: { az: 24, el: 42, dist: 15.5, tx: 0, ty: 0.8, x: 0.02, y: 0.3 },
  reading: { az: 0, el: 66, dist: 6.9, tx: 0.74, ty: 1.05, x: 0, y: -0.06 },
  finaleStart: { az: -10, el: 48, dist: 12, tx: 0, ty: 1, x: 0, y: 0.16 },
  finaleEnd: { az: 20, el: 40, dist: 13.5, tx: 0, ty: 0.8, x: 0.03, y: 0.2 },
};
const KEYS = ["az", "el", "dist", "tx", "ty", "x", "y"] as const;

const ease = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * c * (c * (6 * c - 15) + 10);
};
const RAD = Math.PI / 180;

function CameraRig() {
  const size = useThree((s) => s.size);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const now = useRef<Shot | null>(null);
  const clock = useRef(0);
  const sway = useRef({ x: 0, y: 0, drag: 0 });

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05);
    const { motion, side } = useStage.getState();
    const calm = motion === "calm";
    const aspect = size.width / size.height;
    const wide = Math.min(1, Math.max(0, (aspect - 0.75) / 0.75));
    const set = stage.inFinale ? ["finaleStart", "finaleEnd"] : ["poster", "reading"];
    const k = stage.inFinale ? ease(stage.finale) : ease((stage.hero - 0.1) / 0.55);
    const goal = {} as Shot;
    for (const key of KEYS) {
      const from = THREE.MathUtils.lerp(TALL[set[0]][key], WIDE[set[0]][key], wide);
      const to = THREE.MathUtils.lerp(TALL[set[1]][key], WIDE[set[1]][key], wide);
      goal[key] = from + (to - from) * k;
    }
    if (side === 1) goal.tx = -goal.tx;
    now.current ??= { ...goal };
    const c = now.current;
    for (const key of KEYS) c[key] = calm ? goal[key] : THREE.MathUtils.damp(c[key], goal[key], 8, dt);

    const s = sway.current;
    if (!calm) clock.current += dt;
    s.x = THREE.MathUtils.damp(s.x, calm ? 0 : stage.pointerX, 2, dt);
    s.y = THREE.MathUtils.damp(s.y, calm ? 0 : stage.pointerY, 2, dt);
    s.drag = calm ? stage.drag : THREE.MathUtils.damp(s.drag, stage.drag, 9, dt);

    // The camera is nearly still while the page is being read.
    const alive = stage.inFinale ? 1 : 1 - 0.8 * k;
    const az = (c.az + (Math.sin(clock.current * 0.22) * 2.2 - s.x * 3.5) * alive) * RAD - s.drag;
    const el = (c.el + (Math.sin(clock.current * 0.17) + s.y * 2) * alive) * RAD;
    camera.position.set(
      c.tx + Math.sin(az) * Math.cos(el) * c.dist,
      c.ty + Math.sin(el) * c.dist,
      Math.cos(az) * Math.cos(el) * c.dist,
    );
    camera.lookAt(c.tx, c.ty, 0);
    camera.setViewOffset(size.width, size.height, -c.x * size.width, -c.y * size.height, size.width, size.height);
  });
  return null;
}

function Lights({ shadow }: { shadow: number }) {
  return (
    <>
      <spotLight
        position={LIGHT}
        color="#ffdcab"
        intensity={190}
        angle={0.5}
        penumbra={1}
        decay={2}
        castShadow
        shadow-mapSize={[shadow, shadow]}
        shadow-bias={-0.0012}
        shadow-normalBias={0.05}
        shadow-radius={7}
        shadow-camera-near={3}
        shadow-camera-far={14}
      />
      <spotLight position={[4.5, 3.4, 4.5]} color="#ffe7c4" intensity={62} angle={0.5} penumbra={1} />
      <spotLight position={[4.4, 2.4, -4]} color="#2fbf8f" intensity={12} angle={0.6} penumbra={1} />
      <Environment resolution={64} frames={1}>
        <color attach="background" args={["#030806"]} />
        <Lightformer form="rect" intensity={2.4} color="#ffdca6" position={[-4, 5, -3]} scale={[4, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.6} color="#fff1da" position={[3, 5, 4]} scale={[5, 2, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.8} color="#14614a" position={[6, 1, -3]} scale={[3, 5, 1]} target={[0, 0, 0]} />
      </Environment>
    </>
  );
}

function Floor() {
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <circleGeometry args={[14, 64]} />
      <meshStandardMaterial color="#06201a" roughness={0.62} metalness={0.1} envMapIntensity={0.25} />
    </mesh>
  );
}

/** Lets the graphics driver build its programs in the background before anything is drawn. */
function Compile({ onDone }: { onDone: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let gone = false;
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    gl.compileAsync(scene, camera)
      .catch(() => {})
      .then(() => !gone && onDone());
    return () => {
      gone = true;
    };
  }, [gl, scene, camera, onDone]);
  return null;
}

function Ready({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    if (++frames.current === 3) onReady();
  });
  return null;
}

export default function Scene({ onReady, onLost }: { onReady: () => void; onLost: () => void }) {
  const visible = useStage((s) => s.visible);
  const [compiled, setCompiled] = useState(false);
  const [rich] = useState(() => window.innerWidth >= 1024 && !matchMedia("(pointer: coarse)").matches);
  const [dpr, setDpr] = useState(() =>
    // Large screens stay near three million pixels, which modest graphics chips still draw at full speed.
    Math.min(window.devicePixelRatio, 1.5, Math.max(1, Math.sqrt(3e6 / (window.innerWidth * window.innerHeight)))),
  );

  const done = useCallback(() => setCompiled(true), []);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      stage.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      stage.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  return (
    <Canvas
      shadows="percentage"
      dpr={dpr}
      frameloop={compiled && visible ? "always" : "never"}
      camera={{ fov: 30, near: 0.5, far: 40, position: [3, 6, 7] }}
      gl={{ antialias: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onLost();
        });
      }}
    >
      <color attach="background" args={["#04100d"]} />
      <fog attach="fog" args={["#04100d", 12, 24]} />
      <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(0.75, d - 0.25))} />
      <CameraRig />
      <Suspense fallback={null}>
        <Lights shadow={rich ? 2048 : 1024} />
        <Floor />
        <Rehal />
        <group position={[0, HINGE_Y + COVER / Math.cos(THETA), 0]}>
          <Quran />
        </group>
        <LightShaft />
        <Dust count={rich ? 320 : 140} />
        <Compile onDone={done} />
        <Ready onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
