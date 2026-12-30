"use client";

import { useEffect, useState } from "react";
import { adhkar } from "@/config/memorial";
import { arabicNumber } from "@/lib/quran";
import { Icon } from "../ui/Icon";

const BEADS = 33;
const STEP = 10;
const GAP = 7;
const R = 168;

/** The beads copy the dark wooden masbaha Bilal is holding in his photograph. */
export function Tasbeeh() {
  const [which, setWhich] = useState(0);
  const [counts, setCounts] = useState<number[]>(() => adhkar.map(() => 0));

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("tasbeeh") ?? "null");
      // Saved counts only exist in the browser, so they arrive after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (Array.isArray(saved) && saved.length === adhkar.length) setCounts(saved);
    } catch {}
  }, []);

  const save = (next: number[]) => {
    setCounts(next);
    try {
      localStorage.setItem("tasbeeh", JSON.stringify(next));
    } catch {}
  };

  const count = counts[which];
  const round = Math.floor(count / BEADS);
  const k = count % BEADS;
  const total = counts.reduce((a, b) => a + b, 0);

  const tap = () => {
    save(counts.map((c, i) => (i === which ? c + 1 : c)));
    navigator.vibrate?.((k + 1) % BEADS === 0 ? [30, 60, 30] : 12);
  };

  const place = (angle: number, r = R) => `rotate(${angle}deg) translateY(${-r}px)`;

  return (
    <section
      id="tasbeeh"
      className="overflow-hidden bg-[radial-gradient(60rem_44rem_at_30%_50%,#0c4433,var(--color-emerald-deep)_75%)] py-24 lg:py-32"
    >
      <div className="wrap grid items-center gap-12 lg:grid-cols-2">
        <div className="text-center lg:text-right">
          <h2 className="text-[clamp(2.4rem,5vw,4rem)]">سبّح، واجعل الثواب لبلال</h2>
          <p className="mt-3 text-lg text-ivory/85">اختر الذكر، ثم اضغط على المسبحة مع كل تسبيحة.</p>
          <div role="radiogroup" aria-label="الذكر" className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
            {adhkar.map((d, i) => (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={i === which}
                className={`btn font-amiri text-xl ${i === which ? "bg-ivory text-ink" : "btn-line"}`}
                onClick={() => setWhich(i)}
              >
                {d}
              </button>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-5 lg:justify-start">
            <p className="text-ivory/85">
              {total > 0 ? `مجموع ما سبّحت على هذا الجهاز: ${arabicNumber(total)}` : "يبدأ العد من أول ضغطة."}
            </p>
            {count > 0 && (
              <button
                type="button"
                className="btn btn-line"
                onClick={() => save(counts.map((c, i) => (i === which ? 0 : c)))}
              >
                <Icon name="reset" />
                ابدأ هذا الذكر من جديد
              </button>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={tap}
          aria-label={`${adhkar[which]}، العدد ${count}`}
          className="relative mx-auto aspect-square w-full max-w-[27rem] cursor-pointer touch-manipulation rounded-full select-none lg:max-w-[33rem]"
        >
          <svg viewBox="-215 -215 430 430" className="absolute inset-0 size-full overflow-visible" aria-hidden>
            <defs>
              <radialGradient id="bead" cx="35%" cy="28%" r="78%">
                <stop offset="0" stopColor="#d08a62" />
                <stop offset="0.22" stopColor="#82341f" />
                <stop offset="0.7" stopColor="#3d120a" />
                <stop offset="1" stopColor="#180503" />
              </radialGradient>
              <radialGradient id="metal" cx="35%" cy="28%" r="80%">
                <stop offset="0" stopColor="#fff0cc" />
                <stop offset="0.4" stopColor="#c79a4e" />
                <stop offset="1" stopColor="#5a3d12" />
              </radialGradient>
            </defs>
            <circle r={R} fill="none" stroke="#5a2a18" strokeWidth="2.5" />
            {Array.from({ length: BEADS }, (_, i) => {
              const a = (i - k) * STEP + (i >= k ? GAP : -GAP) - 360 * round;
              return (
                <g key={i} className="bead" style={{ transform: place(a) }}>
                  {/* Undo the turn, so the light always falls from the same side. */}
                  <circle className="bead" r="13.4" fill="url(#bead)" style={{ transform: `rotate(${-a}deg)` }} />
                </g>
              );
            })}
            {(() => {
              const a = (BEADS - 1 - k) * STEP + GAP + 13 - 360 * round;
              return (
                <g className="bead" style={{ transform: place(a) }}>
                  <path
                    d="M0-10V-26M-5-26c-2-10-3-14 0-20h10c3 6 2 10 0 20Z"
                    fill="url(#metal)"
                    stroke="#8a6428"
                    strokeWidth="1.5"
                    transform="translate(0 4)"
                  />
                  <ellipse rx="6.5" ry="11" fill="url(#metal)" />
                </g>
              );
            })()}
          </svg>
          <span className="absolute inset-[24%] flex flex-col items-center justify-center text-center">
            <span className="font-amiri text-[clamp(1.2rem,2.2vw,1.7rem)] leading-relaxed text-gold-light">{adhkar[which]}</span>
            <span className="text-[clamp(4rem,9vw,6.5rem)] leading-[1.15] font-bold">{arabicNumber(count)}</span>
            <span className="text-ivory/80">
              {round > 0 ? `أتممت ${arabicNumber(BEADS)} تسبيحة × ${arabicNumber(round)}` : `من ${arabicNumber(BEADS)}`}
            </span>
          </span>
        </button>
      </div>
    </section>
  );
}
