"use client";

import Image from "next/image";
import { useRef } from "react";
import { memorial, spreads } from "@/config/memorial";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import type { Photo } from "@/lib/photos";
import { stage, useStage } from "@/store/stage";
import { Icon } from "../ui/Icon";
import { useDragToTurn } from "../three/useDragToTurn";

export function Hero({ photo }: { photo: Photo | null }) {
  const root = useRef<HTMLElement>(null);
  const motion = useStage((s) => s.motion);
  const still = useStage((s) => s.drawing === "still");
  const bookOpen = useStage((s) => s.bookOpen);
  const setBookOpen = useStage((s) => s.setBookOpen);
  const spread = useStage((s) => s.spread);
  const setSpread = useStage((s) => s.setSpread);
  const drag = useDragToTurn();

  useGSAP(
    () => {
      if (still) return;
      const calm = motion === "calm";
      const book = root.current!.querySelector<HTMLElement>(".book-ui")!;
      const poster = root.current!.querySelector<HTMLElement>(".poster")!;

      const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
      tl.to(".poster-text", { autoAlpha: 0, yPercent: -18, duration: 0.2 }, 0.05)
        .to(".hero-photo", { opacity: 0, xPercent: 6, duration: 0.24, ease: "power1.in" }, 0.08)
        .fromTo(book, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, 0.6)
        .to({}, { duration: 0.01 }, 0.99);

      const apply = (p: number) => {
        // Without motion the scene has two still states instead of a journey between them.
        const v = calm ? (p < 0.4 ? 0 : 1) : p;
        stage.hero = v;
        tl.progress(v);
        poster.inert = v > 0.2;
        book.inert = v < 0.6;
        if (v < 0.3 && useStage.getState().bookOpen !== null) setBookOpen(null);
        if (v < 0.3) stage.drag = 0;
      };
      const st = ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (s) => apply(s.progress),
        onRefresh: (s) => apply(s.progress),
      });
      apply(st.progress);

      // The canvas keeps drawing until the next section has covered it.
      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "bottom top",
        onToggle: (s) => {
          if (s.isActive) stage.inFinale = false;
          useStage.getState().setVisible(s.isActive);
        },
      });
    },
    { scope: root, dependencies: [motion, still], revertOnUpdate: true },
  );

  const open = bookOpen ?? true;

  return (
    <section ref={root} id="top" className={`relative ${still ? "h-svh" : motion === "calm" ? "h-[220svh]" : "h-[380svh]"}`}>
      <div className="sticky top-0 h-svh touch-pan-y overflow-hidden" {...drag}>
        <div className="poster pointer-events-none absolute inset-0">
          {photo && (
            <div className="hero-photo absolute overflow-hidden">
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                preload
                quality={88}
                sizes="(max-width: 1023px) 115vw, 70vw"
                className="graded object-cover"
                style={{
                  objectPosition: `${photo.focus[0] * 100}% ${photo.focus[1] * 60}%`,
                  transformOrigin: `${photo.focus[0] * 100}% ${photo.focus[1] * 80}%`,
                }}
              />
            </div>
          )}
          <div className="poster-text absolute inset-0">
            <p className="absolute top-[13%] right-[50%] left-0 hidden text-center font-amiri text-[clamp(1.5rem,2.3vw,2.4rem)] text-gold-light wide:block">
              {memorial.hero.basmala}
            </p>
            <p className="absolute inset-x-0 top-[4.2rem] text-center font-amiri text-xl text-gold-light [text-shadow:0_1px_12px_rgb(3_5_4)] wide:hidden">
              {memorial.hero.basmala}
            </p>
            <div className="absolute inset-x-0 top-[41svh] px-5 text-center wide:top-auto wide:right-[4vw] wide:bottom-[7svh] wide:left-auto wide:px-0 wide:text-right">
              <h1 className="text-[clamp(4rem,10.5vw,10.5rem)] leading-[1.25] text-ivory [text-shadow:0_4px_40px_rgb(3_5_4/0.8)]">
                {memorial.name}
              </h1>
              <p className="mt-1 text-[clamp(1.1rem,1.7vw,1.6rem)] text-ivory [text-shadow:0_1px_16px_rgb(3_5_4)]">
                {memorial.hero.line}
              </p>
              <p className="font-amiri text-[clamp(1.1rem,1.7vw,1.6rem)] text-gold-light [text-shadow:0_1px_16px_rgb(3_5_4)]">
                {memorial.hero.dua}
              </p>
            </div>
          </div>
        </div>

        <div hidden={still} className="book-ui invisible absolute inset-x-0 bottom-0 bg-linear-to-t from-obsidian via-obsidian/85 to-transparent pt-16 pb-6 wide:pb-9">
          <div className="wrap flex flex-col items-center gap-4">
            <p className="font-amiri text-2xl text-gold-light" aria-live="polite">
              {spreads[spread].title}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                className="btn btn-line"
                disabled={spread === 0 || !open}
                onClick={() => setSpread(spread - 1)}
              >
                <Icon name="right" />
                الموضع السابق
              </button>
              <button type="button" className="btn btn-gold order-last sm:order-none" onClick={() => setBookOpen(!open)}>
                {open ? "أغلق المصحف" : "افتح المصحف"}
              </button>
              <button
                type="button"
                className="btn btn-line"
                disabled={spread === spreads.length - 1 || !open}
                onClick={() => setSpread(spread + 1)}
              >
                الموضع التالي
                <Icon name="left" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
