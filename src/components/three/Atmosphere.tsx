"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useStage } from "@/store/stage";

const LIGHT = new THREE.Vector3(-2.2, 7.6, -1.9);
const AIM = new THREE.Vector3(0, 0.6, 0);

/** A shaft of light with slow drifting haze inside it. */
export function LightShaft() {
  const mesh = useRef<THREE.Mesh>(null);
  const { geometry, material, position, quaternion } = useMemo(() => {
    const dir = AIM.clone().sub(LIGHT);
    const len = dir.length() * 1.12;
    const g = new THREE.ConeGeometry(2.5, len, 48, 1, true);
    g.translate(0, -len / 2, 0);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { time: { value: 0 }, color: { value: new THREE.Color("#e9c98a") } },
      vertexShader: /* glsl */ `
        varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vW;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          vW = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float time; uniform vec3 color;
        varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vW;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.98,78.23,37.71))) * 43758.54); }
        float n(vec3 p){
          vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x), mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x), f.y),
                     mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x), mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x), f.y), f.z);
        }
        void main() {
          float rim = pow(abs(dot(normalize(vN), normalize(vV))), 2.4);
          float along = smoothstep(0.0, 0.35, vUv.y) * (0.35 + 0.65 * vUv.y);
          float haze = 0.55 + 0.45 * n(vW * 1.1 + vec3(time * 0.05, -time * 0.03, 0.0));
          gl_FragColor = vec4(color, rim * along * haze * 0.13);
          #include <colorspace_fragment>
        }`,
    });
    return {
      geometry: g,
      material: m,
      position: LIGHT,
      quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize()),
    };
  }, []);
  useFrame((_, dt) => {
    if (useStage.getState().motion === "full") material.uniforms.time.value += Math.min(dt, 0.05);
  });
  return <mesh ref={mesh} geometry={geometry} material={material} position={position} quaternion={quaternion} />;
}

export function Dust({ count }: { count: number }) {
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos.set([(Math.random() - 0.5) * 7, Math.random() * 4.5, (Math.random() - 0.5) * 6], i * 3);
      seed[i] = Math.random();
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { time: { value: 0 }, ratio: { value: Math.min(2, window.devicePixelRatio) } },
      vertexShader: /* glsl */ `
        attribute float seed; uniform float time; uniform float ratio; varying float vA;
        void main() {
          vec3 p = position;
          p.y = mod(p.y - time * (0.02 + seed * 0.04), 4.5);
          p.x += sin(time * 0.15 + seed * 40.0) * 0.25;
          p.z += cos(time * 0.12 + seed * 25.0) * 0.25;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          // Brightest where the shaft of light passes
          float d = length(p.xz - vec2(-2.2, -1.9) * (p.y - 0.6) / 7.0);
          vA = smoothstep(2.4, 0.2, d) * (0.25 + 0.75 * seed) * smoothstep(0.0, 0.5, p.y) * smoothstep(4.5, 3.6, p.y);
          gl_PointSize = ratio * (1.2 + seed * 2.6) * 6.0 / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          gl_FragColor = vec4(vec3(0.95, 0.78, 0.48), smoothstep(0.5, 0.05, d) * vA * 0.7);
        }`,
    });
    return { geometry: g, material: m };
  }, [count]);
  useFrame((_, dt) => {
    if (useStage.getState().motion === "full") material.uniforms.time.value += Math.min(dt, 0.05);
  });
  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

export { LIGHT };
