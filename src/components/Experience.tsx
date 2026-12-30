"use client";

import { MotionConfig } from "framer-motion";
import { useEffect, useLayoutEffect, type ReactNode } from "react";
import { memorial } from "@/config/memorial";
import { ScrollTrigger } from "@/lib/gsap";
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
    // Turning pages in the reader changes the height of everything below it.
    const main = document.querySelector("main")!;
    let height = main.offsetHeight;
    let t = 0;
    const seen = new ResizeObserver(() => {
      if (main.offsetHeight === height) return;
      height = main.offsetHeight;
      clearTimeout(t);
      t = window.setTimeout(() => ScrollTrigger.refresh(), 250);
    });
    seen.observe(main);
    return () => {
      seen.disconnect();
      clearTimeout(t);
    };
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
