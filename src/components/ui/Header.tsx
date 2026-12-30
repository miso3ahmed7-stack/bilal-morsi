"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { memorial } from "@/config/memorial";
import { usePlayer } from "@/store/player";
import { useStage } from "@/store/stage";
import { Icon } from "./Icon";

const links = [
  ["#portrait", "بلال"],
  ["#quran", "القرآن"],
  ["#dua", "الدعاء"],
  ["#tasbeeh", "التسبيح"],
  ["#memories", "الصور"],
  ["#sadaqah", "صدقة جارية"],
];

function MotionButton({ label = false }: { label?: boolean }) {
  const mode = useStage((s) => s.motion);
  const setMotion = useStage((s) => s.setMotion);
  const full = mode === "full";
  const text = full ? "إيقاف الحركة" : "تشغيل الحركة";
  return (
    <button
      type="button"
      aria-label={text}
      title={text}
      className={`btn btn-line text-base ${label ? "" : "min-h-10 px-4 py-1"}`}
      onClick={() => {
        const next = full ? "calm" : "full";
        try {
          localStorage.setItem("motion", next);
        } catch {}
        setMotion(next);
      }}
    >
      <Icon name={full ? "still" : "motion"} />
      <span className={label ? "" : "hidden xl:inline"}>{text}</span>
    </button>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const playing = usePlayer((s) => s.playing);
  const toggle = usePlayer((s) => s.toggle);

  useEffect(() => {
    const on = () => setSolid(window.scrollY > window.innerHeight * 2.2);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", key);
    };
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-500 ${solid || open ? "bg-obsidian/95" : "bg-linear-to-b from-obsidian/80 to-transparent"}`}
    >
      <div className="wrap flex h-16 items-center justify-between gap-6">
        <a href="#top" className="font-display text-2xl text-gold-light" onClick={() => setOpen(false)}>
          {memorial.name}
        </a>
        <nav aria-label="أقسام الموقع" className="hidden gap-7 lg:flex">
          {links.map(([href, name]) => (
            <a key={href} href={href} className="py-2 text-ivory/80 transition-colors hover:text-gold-light">
              {name}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {playing && (
            <button type="button" onClick={toggle} className="btn btn-gold min-h-10 px-4 py-1 text-base">
              <Icon name="pause" />
              <span className="hidden sm:inline">إيقاف التلاوة</span>
              <span className="sr-only sm:hidden">إيقاف التلاوة</span>
            </button>
          )}
          <div className="hidden lg:block">
            <MotionButton />
          </div>
          <button
            type="button"
            className="grid size-11 place-items-center lg:hidden"
            aria-expanded={open}
            aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
            onClick={() => setOpen(!open)}
          >
            <Icon name={open ? "close" : "menu"} size={26} />
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="أقسام الموقع"
            className="absolute inset-x-0 top-16 flex h-[calc(100dvh-4rem)] flex-col gap-1 overflow-auto bg-obsidian/98 px-6 pt-6 pb-10 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {links.map(([href, name]) => (
              <a key={href} href={href} className="py-1 font-amiri text-3xl font-bold" onClick={() => setOpen(false)}>
                {name}
              </a>
            ))}
            <div className="mt-6">
              <MotionButton label />
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
