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
import { getPhotos } from "@/lib/photos";
import type { Surah } from "@/lib/quran";

export default async function Home() {
  const { photos, hero, portrait } = await getPhotos();
  // Quran text is never typed into the code: it is read from the verified files.
  const fajr: Surah = JSON.parse(await readFile(path.join(process.cwd(), "public/quran/89.json"), "utf8"));
  const verses = fajr.ayahs.slice(26, 30);

  return (
    <Experience>
      <Hero photo={hero} />
      <Portrait photo={portrait} verses={verses} />
      <Reader />
      <Dua />
      <Tasbeeh />
      <Gallery photos={photos} showPlaceholders={process.env.NODE_ENV === "development"} />
      <Sadaqah />
      <Finale />
    </Experience>
  );
}
