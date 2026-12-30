"use client";

import { useRef, useState } from "react";
import { memorial } from "@/config/memorial";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { stage, useStage } from "@/store/stage";
import { Icon } from "../ui/Icon";
import { useDragToTurn } from "../three/useDragToTurn";

export function Finale() {
  const root = useRef<HTMLElement>(null);
  const motion = useStage((s) => s.motion);
  const [shared, setShared] = useState(false);
  const drag = useDragToTurn();

  useGSAP(
    () => {
      const calm = motion === "calm";
      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "bottom top",
        onToggle: (s) => {
          if (s.isActive) {
            stage.inFinale = true;
            stage.drag = 0;
            useStage.getState().setBookOpen(null);
          }
          useStage.getState().setVisible(s.isActive);
        },
      });
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (s) => (stage.finale = calm ? 1 : s.progress),
        onRefresh: (s) => (stage.finale = calm ? 1 : s.progress),
      });
      if (calm) return;
      gsap
        .timeline({
          defaults: { ease: "power1.out" },
          scrollTrigger: { trigger: root.current, start: "top 40%", end: "bottom bottom", scrub: 0.6 },
        })
        .from(".prayer span", { opacity: 0, filter: "blur(12px)", stagger: 0.3, duration: 0.35 })
        .from(".closing", { autoAlpha: 0, duration: 0.2 });
    },
    { scope: root, dependencies: [motion], revertOnUpdate: true },
  );

  const share = async () => {
    const data = { title: `${memorial.name}، رحمه الله`, text: memorial.hero.dua, url: location.origin };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(`${data.text}\n${data.url}`);
        setShared(true);
        setTimeout(() => setShared(false), 2000);
      }
    } catch {}
  };

  return (
    <section ref={root} id="prayer" className={motion === "calm" ? "relative h-svh" : "relative h-[260svh]"}>
      <div className="sticky top-0 flex h-svh touch-pan-y flex-col justify-between overflow-hidden" {...drag}>
        <h2 className="prayer px-5 pt-[13svh] text-center font-display text-[clamp(2.1rem,4.3vw,4.8rem)] leading-[1.7] [text-shadow:0_2px_30px_#030504] wide:mr-[5vw] wide:w-[48vw] wide:px-0 wide:pt-[27svh] wide:text-right">
          {memorial.finale.map((l) => (
            <span key={l} className="block">
              {l}
            </span>
          ))}
        </h2>
        <div className="closing flex justify-center bg-linear-to-t from-obsidian to-transparent pt-10 pb-8">
          <button type="button" className="btn btn-gold" onClick={share}>
            <Icon name="share" />
            {shared ? "نُسخ رابط الموقع" : "شارك الموقع ليُدعى له"}
          </button>
        </div>
      </div>
    </section>
  );
}
