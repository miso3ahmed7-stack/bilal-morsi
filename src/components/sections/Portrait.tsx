"use client";

import Image from "next/image";
import { useRef } from "react";
import { memorial } from "@/config/memorial";
import { gsap, useGSAP } from "@/lib/gsap";
import type { Photo } from "@/lib/photos";
import { arabicNumber, type Ayah } from "@/lib/quran";
import { useStage } from "@/store/stage";

export function Portrait({ photo, verses }: { photo: Photo | null; verses: Ayah[] }) {
  const root = useRef<HTMLElement>(null);
  const motion = useStage((s) => s.motion);

  useGSAP(
    () => {
      if (motion === "calm") return;
      // The photograph is uncovered like a print being lifted out of its sleeve.
      gsap.fromTo(
        ".print",
        { clipPath: "inset(100% 0% 0% 0%)" },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          ease: "none",
          scrollTrigger: { trigger: ".mat", start: "top 85%", end: "top 15%", scrub: 0.25 },
        },
      );
      gsap.fromTo(
        ".print img",
        { scale: 1.18 },
        { scale: 1, ease: "none", scrollTrigger: { trigger: ".mat", start: "top 85%", end: "bottom 60%", scrub: 0.25 } },
      );
    },
    { scope: root, dependencies: [motion], revertOnUpdate: true },
  );

  return (
    <section
      ref={root}
      id="portrait"
      className="bg-[radial-gradient(90rem_60rem_at_80%_30%,#0b4232,#04211a_70%)] py-24 lg:py-36"
    >
      <div className="wrap grid items-center gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-20">
        {photo && (
          <figure className="mat mx-auto w-full max-w-[34rem] bg-ivory p-[clamp(1rem,2.6vw,2.2rem)] shadow-[0_50px_90px_-40px_#000]">
            <div className="border border-gold p-1.5">
              <div className="print overflow-hidden" style={{ aspectRatio: `${photo.width}/${photo.height}` }}>
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  width={photo.width}
                  height={photo.height}
                  sizes="(max-width: 1023px) 90vw, 34rem"
                  quality={88}
                  className="graded size-full object-cover"
                />
              </div>
            </div>
          </figure>
        )}
        <div>
          <blockquote className="font-quran text-[clamp(1.7rem,3.1vw,2.9rem)] leading-[2.35] text-gold-light">
            {verses.map((v) => (
              <span key={v.n}>
                {v.t} <span className="text-gold">{`\u06DD${arabicNumber(v.n)}`}</span>{" "}
              </span>
            ))}
          </blockquote>
          <p className="mt-2 text-ivory/75">سورة الفجر</p>
          <h2 className="mt-10 text-[clamp(2.6rem,5vw,4.4rem)]">{memorial.name}، رحمه الله</h2>
          {(memorial.born || memorial.passed) && (
            <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-2 text-lg">
              {memorial.born && (
                <div>
                  <dt className="text-ivory/70">وُلد</dt>
                  <dd>{memorial.born}</dd>
                </div>
              )}
              {memorial.passed && (
                <div>
                  <dt className="text-ivory/70">توفاه الله</dt>
                  <dd>{memorial.passed}</dd>
                </div>
              )}
            </dl>
          )}
          <p className="mt-4 max-w-[34ch] text-xl text-ivory/90">
            هذا المكان له. اقرأ ما تيسّر من القرآن، وادعُ له، وسبّح، واجعل ثواب ذلك لبلال.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#dua" className="btn btn-gold">
              ادعُ لبلال
            </a>
            <a href="#quran" className="btn btn-line">
              اقرأ القرآن
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
