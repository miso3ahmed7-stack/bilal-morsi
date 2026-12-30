"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Bloom, DepthOfField, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { stage, useStage } from "@/store/stage";
import { COVER, THETA } from "./bookMath";
import { Dust, LIGHT, LightShaft } from "./Atmosphere";
import { Quran } from "./Quran";
import { HINGE_Y, Rehal } from "./Rehal";

/** az/el in degrees; x/y move the subject on screen as a fraction of the view. */
type Shot = { az: number; el: number; dist: number; ty: number; x: number; y: number };

const WIDE: Record<string, Shot> = {
  poster: { az: 24, el: 40, dist: 9.4, ty: 0.95, x: -0.24, y: 0.09 },
  reading: { az: 0, el: 60, dist: 6.1, ty: 1.45, x: 0, y: -0.045 },
  finaleStart: { az: -10, el: 50, dist: 8, ty: 1.25, x: -0.23, y: 0.06 },
  finaleEnd: { az: 24, el: 38, dist: 9.2, ty: 0.95, x: -0.23, y: 0.05 },
};
const TALL: Record<string, Shot> = {
  poster: { az: 24, el: 42, dist: 16, ty: 0.95, x: 0.02, y: 0.345 },
  reading: { az: 0, el: 60, dist: 11.2, ty: 1.4, x: 0, y: -0.04 },
  finaleStart: { az: -10, el: 48, dist: 12, ty: 1.2, x: 0, y: 0.16 },
  finaleEnd: { az: 20, el: 40, dist: 13.5, ty: 0.95, x: 0.03, y: 0.2 },
};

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
    const calm = useStage.getState().motion === "calm";
    const aspect = size.width / size.height;
    const wide = Math.min(1, Math.max(0, (aspect - 0.75) / 0.75));
    const set = stage.inFinale ? ["finaleStart", "finaleEnd"] : ["poster", "reading"];
    const k = stage.inFinale ? ease(stage.finale) : ease((stage.hero - 0.12) / 0.56);
    const goal = {} as Shot;
    for (const key of ["az", "el", "dist", "ty", "x", "y"] as const) {
      const from = THREE.MathUtils.lerp(TALL[set[0]][key], WIDE[set[0]][key], wide);
      const to = THREE.MathUtils.lerp(TALL[set[1]][key], WIDE[set[1]][key], wide);
      goal[key] = from + (to - from) * k;
    }
    now.current ??= { ...goal };
    const c = now.current;
    for (const key of Object.keys(goal) as (keyof Shot)[])
      c[key] = calm ? goal[key] : THREE.MathUtils.damp(c[key], goal[key], 4.5, dt);

    const s = sway.current;
    if (!calm) clock.current += dt;
    s.x = THREE.MathUtils.damp(s.x, calm ? 0 : stage.pointerX, 2, dt);
    s.y = THREE.MathUtils.damp(s.y, calm ? 0 : stage.pointerY, 2, dt);
    s.drag = calm ? stage.drag : THREE.MathUtils.damp(s.drag, stage.drag, 6, dt);

    const az = (c.az + Math.sin(clock.current * 0.22) * 2.2 - s.x * 3.5) * RAD - s.drag;
    const el = (c.el + Math.sin(clock.current * 0.17) * 1 + s.y * 2) * RAD;
    camera.position.set(
      Math.sin(az) * Math.cos(el) * c.dist,
      c.ty + Math.sin(el) * c.dist,
      Math.cos(az) * Math.cos(el) * c.dist,
    );
    camera.lookAt(0, c.ty, 0);
    camera.setViewOffset(size.width, size.height, -c.x * size.width, -c.y * size.height, size.width, size.height);
  });
  return null;
}

function Lights({ shadow }: { shadow: number }) {
  const spot = useRef<THREE.SpotLight>(null);
  return (
    <>
      <spotLight
        ref={spot}
        position={LIGHT}
        color="#ffd9a0"
        intensity={205}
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
      <spotLight position={[4.5, 3.4, 4.5]} color="#ffe7c4" intensity={46} angle={0.5} penumbra={1} />
      <spotLight position={[4.4, 2.4, -4]} color="#2fbf8f" intensity={9} angle={0.6} penumbra={1} />
      <Environment resolution={128} frames={1}>
        <color attach="background" args={["#020403"]} />
        <Lightformer form="rect" intensity={2.2} color="#ffdca6" position={[-4, 5, -3]} scale={[4, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.5} color="#fff1da" position={[3, 5, 4]} scale={[5, 2, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.8} color="#14614a" position={[6, 1, -3]} scale={[3, 5, 1]} target={[0, 0, 0]} />
      </Environment>
    </>
  );
}

function Floor() {
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <circleGeometry args={[14, 64]} />
      <meshStandardMaterial color="#050d0a" roughness={0.5} metalness={0.2} envMapIntensity={0.3} />
    </mesh>
  );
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
  const [rich] = useState(() => window.innerWidth >= 1024 && !matchMedia("(pointer: coarse)").matches);
  const [effects, setEffects] = useState(rich);
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio, rich ? 1.75 : 1.5));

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
      shadows="percentage"      dpr={dpr}
      frameloop={visible ? "always" : "never"}
      camera={{ fov: 30, near: 0.5, far: 40, position: [3, 6, 7] }}
      gl={{ antialias: !rich, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onLost();
        });
      }}
    >
      <color attach="background" args={["#030504"]} />
      <fog attach="fog" args={["#030504", 14, 26]} />
      <PerformanceMonitor
        onDecline={() => {
          setDpr(1);
          setEffects(false);
        }}
      />
      <CameraRig />
      <Suspense fallback={null}>
        <Lights shadow={rich ? 2048 : 1024} />
        <Floor />
        <Rehal />
        <group position={[0, HINGE_Y + COVER / Math.cos(THETA), 0]}>
          <Quran />
        </group>
        <LightShaft />
        <Dust count={rich ? 420 : 160} />
        <Ready onReady={onReady} />
      </Suspense>
      {effects && (
        <EffectComposer multisampling={4}>
          <DepthOfField target={[0, 1.3, 0.2]} worldFocusRange={4.2} bokehScale={2} />
          <Bloom luminanceThreshold={0.95} intensity={0.22} mipmapBlur />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <Vignette offset={0.3} darkness={0.6} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
