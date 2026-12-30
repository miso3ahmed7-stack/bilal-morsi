"use client";

import { MotionConfig } from "framer-motion";
import Lenis from "lenis";
import { useEffect, useLayoutEffect, type ReactNode } from "react";
import { memorial } from "@/config/memorial";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { useStage, type Motion } from "@/store/stage";
import { Header } from "./ui/Header";
import { Stage } from "./three/Stage";

export function Experience({ children }: { children: ReactNode }) {
  const motion = useStage((s) => s.motion);
  const setMotion = useStage((s) => s.setMotion);

  useLayoutEffect(() => {
    setMotion((document.documentElement.dataset.motion as Motion) ?? "calm");
  }, [setMotion]);

  useEffect(() => {
    if (motion !== "full") return;
    const lenis = new Lenis({ anchors: true, lerp: 0.11 });
    const tick = (t: number) => lenis.raf(t * 1000);
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [motion]);

  useEffect(() => {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }, []);

  return (
    <MotionConfig reducedMotion={motion === "calm" ? "always" : "never"}>
      <Stage />
      <Header />
      <main className="relative z-10">{children}</main>
      <div className="intro fixed inset-0 z-50 place-items-center bg-obsidian" aria-hidden>
        <p className="px-6 py-8 text-center font-amiri text-[clamp(2.2rem,7vw,5.5rem)] leading-[1.8] text-gold-light">
          {memorial.hero.basmala}
        </p>
      </div>
    </MotionConfig>
  );
}
