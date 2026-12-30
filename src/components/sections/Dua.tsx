"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { memorial, type Dua as DuaText } from "@/config/memorial";
import { arabicNumber } from "@/lib/quran";
import { Icon } from "../ui/Icon";

export function Dua({ items }: { items: (DuaText & { quran?: boolean })[] }) {
  const [i, setI] = useState(0);
  const [amen, setAmen] = useState(0);
  const [copied, setCopied] = useState(false);
  const dua = items[i];
  const done = amen >= 3;
  const go = (step: number) => {
    setI((i + step + items.length) % items.length);
    setCopied(false);
  };

  const share = () => {
    const text = `${dua.text}\n\nادعُ لـ${memorial.name}: ${location.origin}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(dua.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <section id="dua" className="lattice bg-emerald-deep py-24 lg:py-32">
      <div className="wrap relative max-w-[62rem] text-center">
        <h2 className="text-[clamp(2.4rem,5vw,4rem)]">ادعُ لبلال</h2>
        <div className="lawha mt-10 grid min-h-[31rem] place-items-center px-[clamp(1.4rem,6vw,5rem)] py-12 sm:min-h-[30rem]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.figure
              key={i}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <blockquote className={`${dua.quran ? "font-quran" : "font-amiri"} text-[clamp(1.4rem,2.7vw,2.2rem)] leading-[2.1] text-balance text-gold-light`}>
                {dua.text}
              </blockquote>
              <figcaption className="mt-5 text-ivory/75">{dua.source}</figcaption>
            </motion.figure>
          </AnimatePresence>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            className="btn btn-gold min-w-44 text-xl"
            onClick={() => {
              setAmen(amen + 1);
              go(1);
            }}
          >
            آمين
          </button>
          <button type="button" className="btn btn-line" onClick={() => go(-1)}>
            <Icon name="right" />
            الدعاء السابق
          </button>
          <button type="button" className="btn btn-line" onClick={share}>
            <Icon name="share" />
            أرسله على واتساب
          </button>
          <button type="button" className="btn btn-line" onClick={copy}>
            <Icon name="copy" />
            {copied ? "نُسخ الدعاء" : "انسخ الدعاء"}
          </button>
        </div>
        <p className="mt-6 min-h-8 text-ivory/80" aria-live="polite">
          {done ? `تقبّل الله دعاءك، ولك بمثله. الدعاء ${arabicNumber(i + 1)} من ${arabicNumber(items.length)}.` : `الدعاء ${arabicNumber(i + 1)} من ${arabicNumber(items.length)}. اضغط «آمين» لينتقل إلى التالي.`}
        </p>
      </div>
    </section>
  );
}
