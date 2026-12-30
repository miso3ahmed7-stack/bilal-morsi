"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { reciters } from "@/config/memorial";
import {
  arabicNumber,
  getIndex,
  getPage,
  hasBasmala,
  LAST_PAGE,
  plainName,
  type PagePart,
  type QuranIndex,
} from "@/lib/quran";
import { usePlayer } from "@/store/player";
import { Icon } from "../ui/Icon";

const quick = [1, 18, 36, 67, 112];
const field = "h-12 rounded-full border border-gold-ink/40 px-5 text-ink hover:border-gold-ink";

export function Reader() {
  const { page, reciter, playing, error, current, setPage, setReciter, toggle, playFrom } = usePlayer();
  const [index, setIndex] = useState<QuranIndex | null>(null);
  const [data, setData] = useState<{ page: number; direction: number; basmala: string; parts: PagePart[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [picked, setPicked] = useState(0);
  const shown = useRef(1);

  // Return to the page where the visitor stopped last time.
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem("quran-page"));
      if (saved >= 1 && saved <= LAST_PAGE) setPage(saved);
    } catch {}
  }, [setPage]);

  useEffect(() => {
    let gone = false;
    Promise.all([getIndex(), getPage(page)])
      .then(([i, p]) => {
        if (gone) return;
        const direction = page >= shown.current ? 1 : -1;
        shown.current = page;
        setIndex(i);
        setData({ page, direction, ...p });
        setFailed(false);
        try {
          localStorage.setItem("quran-page", String(page));
        } catch {}
        if (page < LAST_PAGE) getPage(page + 1).catch(() => {});
      })
      .catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
    };
  }, [page, attempt]);

  // Several short surahs share a page: keep showing the one that was chosen.
  const surahHere = data?.parts.find((p) => p.surah.n === picked)?.surah.n ?? data?.parts[0]?.surah.n ?? 1;

  return (
    <section id="quran" className="band bg-ivory py-28 text-ink lg:py-36">
      <div className="wrap">
        <h2 className="text-center text-[clamp(2.4rem,5vw,4rem)] text-emerald">اقرأ القرآن</h2>
        <p className="mx-auto mt-2 max-w-[46ch] text-center text-lg text-ink/80">
          المصحف كاملًا بصفحاته. اضغط على أي آية لتسمعها، والموقع يحفظ لك آخر صفحة وصلت إليها.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <label>
            <span className="sr-only">السورة</span>
            <select
              className={field}
              value={surahHere}
              onChange={(e) => {
                const s = index?.surahs[+e.target.value - 1];
                if (!s) return;
                setPicked(s.n);
                setPage(s.page);
              }}
            >
              {(index?.surahs ?? []).map((s) => (
                <option key={s.n} value={s.n}>
                  {arabicNumber(s.n)}. {plainName(s.name)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">القارئ</span>
            <select className={field} value={reciter} onChange={(e) => setReciter(e.target.value)}>
              {reciters.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="btn btn-gold min-w-40" onClick={toggle}>
            <Icon name={playing ? "pause" : "play"} />
            {playing ? "إيقاف التلاوة" : "استمع"}
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn btn-line size-12 p-0 text-sm"
              aria-label="تصغير الخط"
              disabled={zoom <= 0.8}
              onClick={() => setZoom((z) => +(z - 0.1).toFixed(1))}
            >
              أ−
            </button>
            <button
              type="button"
              className="btn btn-line size-12 p-0 text-xl"
              aria-label="تكبير الخط"
              disabled={zoom >= 1.5}
              onClick={() => setZoom((z) => +(z + 0.1).toFixed(1))}
            >
              أ+
            </button>
          </div>
        </div>
        {error && (
          <p role="alert" className="mt-4 text-center text-[#8a2f14]">
            لم تعمل التلاوة. تأكد من اتصال الإنترنت ثم اضغط «استمع».
          </p>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-1">
          {index &&
            quick.map((n) => (
              <button
                key={n}
                type="button"
                className="cursor-pointer py-2 text-gold-ink underline decoration-gold/50 underline-offset-8 hover:decoration-gold-ink"
                onClick={() => setPage(index.surahs[n - 1].page)}
              >
                {plainName(index.surahs[n - 1].name)}
              </button>
            ))}
        </div>

        <div className="mx-auto mt-8 max-w-[46rem] [perspective:1800px]">
          <AnimatePresence mode="wait" initial={false} custom={data?.direction ?? 1}>
            {data && (
              <motion.article
                key={data.page}
                className="mushaf min-h-[34rem] px-[clamp(1.1rem,4.5vw,3.5rem)] pt-8 pb-6"
                aria-label={`صفحة ${data.page} من المصحف`}
                custom={data.direction}
                variants={{
                  enter: (d: number) => ({ rotateY: d * 60, opacity: 0 }),
                  rest: { rotateY: 0, opacity: 1 },
                  leave: (d: number) => ({ rotateY: d * -60, opacity: 0 }),
                }}
                style={{ transformOrigin: "100% 50%" }}
                initial="enter"
                animate="rest"
                exit="leave"
                transition={{ duration: 0.32, ease: [0.4, 0, 0.2, 1] }}
              >
                {data.parts.map(({ surah, ayahs, starts }) => (
                  <div key={surah.n}>
                    {starts && (
                      <>
                        <h3 className="mt-2 mb-3 bg-emerald px-4 py-2 text-center font-amiri text-2xl font-bold text-gold-light outline-1 -outline-offset-4 outline-gold">
                          سورة {plainName(surah.name)}
                        </h3>
                        {hasBasmala(surah.n) && (
                          <p
                            className="rounded-md text-center font-quran text-3xl leading-[2.2] transition-colors data-[now=true]:bg-gold/35"
                            data-now={!!current?.basmala && current.surah === surah.n}
                          >
                            {data.basmala}
                          </p>
                        )}
                      </>
                    )}
                    <p
                      className="text-justify font-quran leading-[2.35] [text-align-last:center]"
                      style={{ fontSize: `calc(clamp(1.45rem, 3.4vw, 1.9rem) * ${zoom})` }}
                    >
                      {ayahs.map((a) => (
                        <span
                          key={a.n}
                          role="button"
                          tabIndex={0}
                          className="ayah"
                          data-now={!!current && !current.basmala && current.surah === surah.n && current.ayah === a.n}
                          onClick={() => playFrom(surah.n, a.n)}
                          onKeyDown={(e) => {
                            if (e.key !== "Enter" && e.key !== " ") return;
                            e.preventDefault();
                            playFrom(surah.n, a.n);
                          }}
                        >
                          {a.t} <span className="text-gold-ink">{`\u06DD${arabicNumber(a.n)}`}</span>{" "}
                        </span>
                      ))}
                    </p>
                  </div>
                ))}
                <p className="mt-5 text-center text-gold-ink">{arabicNumber(data.page)}</p>
              </motion.article>
            )}
          </AnimatePresence>
          {!data && (
            <div className="mushaf grid min-h-[34rem] place-items-center text-center">
              {failed ? (
                <div>
                  <p>لم تُحمَّل الصفحة. تأكد من الاتصال ثم أعد المحاولة.</p>
                  <button type="button" className="btn btn-gold mt-4" onClick={() => setAttempt(attempt + 1)}>
                    أعد المحاولة
                  </button>
                </div>
              ) : (
                <p>يُفتح المصحف…</p>
              )}
            </div>
          )}
          <div className="mt-6 flex items-center justify-between">
            <button type="button" className="btn btn-line" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              <Icon name="right" />
              السابقة
            </button>
            <button type="button" className="btn btn-line" disabled={page >= LAST_PAGE} onClick={() => setPage(page + 1)}>
              التالية
              <Icon name="left" />
            </button>
          </div>
          {data && failed && (
            <p role="alert" className="mt-3 text-center text-[#8a2f14]">
              لم تُحمَّل الصفحة المطلوبة. تأكد من الاتصال ثم اضغط مرة أخرى.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
