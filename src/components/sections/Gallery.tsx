"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { memorial } from "@/config/memorial";
import { gsap, useGSAP } from "@/lib/gsap";
import type { Photo } from "@/lib/photos";
import { useStage } from "@/store/stage";
import { Icon } from "../ui/Icon";

type Area = Photo["details"][number]["area"];
type Tile = { photo: Photo; index: number; alt: string; area?: Area };

/** Shows part of a photograph by positioning the original file, never by editing it. */
function Picture({ tile, sizes }: { tile: Tile; sizes: string }) {
  const { photo, area } = tile;
  if (!area)
    return (
      <Image src={photo.src} alt={tile.alt} width={photo.width} height={photo.height} sizes={sizes} className="graded w-full" />
    );
  const [x, y, w, h] = area;
  return (
    <span className="relative block overflow-hidden" style={{ aspectRatio: `${w * photo.width}/${h * photo.height}` }}>
      <Image
        src={photo.src}
        alt={tile.alt}
        width={photo.width}
        height={photo.height}
        sizes="1200px"
        quality={88}
        className="graded absolute max-w-none"
        style={{ width: `${100 / w}%`, height: "auto", left: `${(-x / w) * 100}%`, top: `${(-y / h) * 100}%` }}
      />
    </span>
  );
}

function Lightbox({ photos, at, close, go }: { photos: Photo[]; at: number; close: () => void; go: (n: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const photo = photos[at];
  const many = photos.length > 1;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
      before?.focus();
    };
  }, []);

  // Rendered on the body, so it sits above the site header.
  return createPortal(
    <motion.div
      ref={box}
      role="dialog"
      aria-modal
      aria-label="عارض الصور"
      tabIndex={-1}
      data-lenis-prevent
      className="fixed inset-0 z-50 flex flex-col bg-obsidian/97 outline-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
        if (many && e.key === "ArrowLeft") go(at + 1);
        if (many && e.key === "ArrowRight") go(at - 1);
        if (e.key === "Tab") {
          const items = [...box.current!.querySelectorAll<HTMLElement>("button")];
          const edge = e.shiftKey ? items[0] : items[items.length - 1];
          if (document.activeElement === edge || document.activeElement === box.current) {
            e.preventDefault();
            (e.shiftKey ? items[items.length - 1] : items[0]).focus();
          }
        }
      }}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className="flex justify-end p-3">
        <button type="button" className="grid size-12 cursor-pointer place-items-center" aria-label="إغلاق" onClick={close}>
          <Icon name="close" size={28} />
        </button>
      </div>
      <motion.div
        key={photo.src}
        className="relative mx-4 min-h-0 flex-1 touch-pan-y"
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        drag={many ? "x" : false}
        dragConstraints={{ left: 0, right: 0 }}
        onDragEnd={(_, i) => {
          if (i.offset.x > 70) go(at + 1);
          if (i.offset.x < -70) go(at - 1);
        }}
      >
        <Image src={photo.src} alt={photo.alt} fill sizes="100vw" quality={88} draggable={false} className="object-contain" />
      </motion.div>
      <div className="flex min-h-20 items-center justify-center gap-6 p-4 text-center">
        {many && (
          <button type="button" className="btn btn-line" onClick={() => go(at - 1)}>
            <Icon name="right" />
            السابقة
          </button>
        )}
        <p>{photo.caption}</p>
        {many && (
          <button type="button" className="btn btn-line" onClick={() => go(at + 1)}>
            التالية
            <Icon name="left" />
          </button>
        )}
      </div>
    </motion.div>,
    document.body,
  );
}

export function Gallery({ photos, showPlaceholders }: { photos: Photo[]; showPlaceholders: boolean }) {
  const root = useRef<HTMLElement>(null);
  const mode = useStage((s) => s.motion);
  const [open, setOpen] = useState<number | null>(null);
  const go = (n: number) => setOpen((n + photos.length) % photos.length);

  const tiles: Tile[] = photos.map((photo, index) => ({ photo, index, alt: photo.alt }));
  // With only a few photographs, closer looks at them fill the wall. They step aside as more arrive.
  if (photos.length < 4)
    photos.forEach((photo, index) => photo.details.forEach((d) => tiles.push({ photo, index, alt: d.alt, area: d.area })));
  const blanks = showPlaceholders ? Math.max(0, 5 - tiles.length) : 0;
  const cols = tiles.length + blanks >= 5 ? "lg:columns-3" : "";

  useGSAP(
    () => {
      if (mode === "calm" || !matchMedia("(min-width: 640px)").matches) return;
      gsap.utils.toArray<HTMLElement>(".tile").forEach((el, i) => {
        gsap.fromTo(
          el,
          { y: 50 + (i % 3) * 40 },
          { y: 0, ease: "none", scrollTrigger: { trigger: root.current, start: "top 80%", end: "top -10%", scrub: 0.8 } },
        );
      });
    },
    { scope: root, dependencies: [mode, tiles.length], revertOnUpdate: true },
  );

  if (!tiles.length && !blanks) return null;

  return (
    <section ref={root} id="memories" className="bg-obsidian py-24 lg:py-36">
      <div className="wrap">
        <h2 className="mb-12 text-[clamp(2.4rem,5vw,4rem)]">صور بلال</h2>
        <div className={`gap-6 sm:columns-2 ${cols}`}>
          {tiles.map((t) => (
            <figure key={t.photo.src + t.alt} className="tile mb-6 break-inside-avoid">
              <button
                type="button"
                className="group block w-full cursor-zoom-in overflow-hidden"
                aria-label={`كبّر الصورة: ${t.alt}`}
                onClick={() => setOpen(t.index)}
              >
                <span className="block transition-transform duration-700 ease-out group-hover:scale-[1.03]">
                  <Picture tile={t} sizes="(max-width: 639px) 92vw, 38rem" />
                </span>
              </button>
              {!t.area && t.photo.caption && <figcaption className="mt-2 text-ivory/85">{t.photo.caption}</figcaption>}
            </figure>
          ))}
          {Array.from({ length: blanks }, (_, i) => (
            <div
              key={i}
              className="tile mb-6 grid aspect-[4/3] break-inside-avoid place-items-center border border-dashed border-gold/50 p-6 text-center text-ivory/80"
            >
              <span className="grid justify-items-center gap-2">
                <Icon name="image" size={32} />
                <span>مكان صورة جديدة</span>
                <bdi dir="ltr" className="text-sm">
                  public/assets/bilal/{String(photos.length + i + 1).padStart(2, "0")}.jpg
                </bdi>
              </span>
            </div>
          ))}
        </div>

        {memorial.memories.length > 0 && (
          <div className="mt-20 grid gap-12 lg:grid-cols-2">
            {memorial.memories.map((m) => (
              <figure key={m.text}>
                <blockquote className="font-amiri text-2xl leading-[2]">{m.text}</blockquote>
                <figcaption className="mt-2 text-gold-light">{m.from}</figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
      <AnimatePresence>
        {open !== null && <Lightbox photos={photos} at={open} close={() => setOpen(null)} go={go} />}
      </AnimatePresence>
    </section>
  );
}
