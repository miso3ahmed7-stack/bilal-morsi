import { readFile } from "node:fs/promises";
import path from "node:path";
import { Experience } from "@/components/Experience";
import { Dua } from "@/components/sections/Dua";
import { Finale } from "@/components/sections/Finale";
import { Gallery } from "@/components/sections/Gallery";
import { Hero } from "@/components/sections/Hero";
import { Portrait } from "@/components/sections/Portrait";
import { Reader } from "@/components/sections/Reader";
import { Sadaqah } from "@/components/sections/Sadaqah";
import { Tasbeeh } from "@/components/sections/Tasbeeh";
import { duas, quranDuas } from "@/config/memorial";
import { getPhotos } from "@/lib/photos";
import type { Surah } from "@/lib/quran";

// Quran text is never typed into the code: it is read from the verified files.
const readSurah = async (n: number): Promise<Surah> =>
  JSON.parse(await readFile(path.join(process.cwd(), `public/quran/${n}.json`), "utf8"));

export default async function Home() {
  const { photos, hero, portrait } = await getPhotos();
  const verses = (await readSurah(89)).ayahs.slice(26, 30);
  const fromQuran = await Promise.all(
    quranDuas.map(async (d) => ({ text: (await readSurah(d.surah)).ayahs[d.ayah - 1].t, source: d.source, quran: true })),
  );

  return (
    <Experience>
      <Hero photo={hero} />
      <Portrait photo={portrait} verses={verses} />
      <Reader />
      <Dua items={[...duas.slice(0, 2), ...fromQuran, ...duas.slice(2)]} />
      <Tasbeeh />
      <Gallery photos={photos} showPlaceholders={process.env.NODE_ENV === "development"} />
      <Sadaqah />
      <Finale />
    </Experience>
  );
}
