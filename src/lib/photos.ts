import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { memorial } from "@/config/memorial";

export type Photo = {
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  /** Where the face is, as fractions from the left and top. */
  focus: [number, number];
  details: { alt: string; area: [number, number, number, number] }[];
};

const DIR = path.join(process.cwd(), "public", "assets", "bilal");

export async function getPhotos() {
  const files = (await readdir(DIR)).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f)).sort();
  let meta: Record<string, Partial<Photo>> = {};
  try {
    meta = JSON.parse(await readFile(path.join(DIR, "photos.json"), "utf8"));
  } catch {
    // photos.json is optional
  }

  const photos: Photo[] = await Promise.all(
    files.map(async (file) => {
      const m = await sharp(path.join(DIR, file)).metadata();
      const turned = (m.orientation ?? 1) >= 5;
      return {
        src: `/assets/bilal/${encodeURIComponent(file)}`,
        width: (turned ? m.height : m.width) ?? 1200,
        height: (turned ? m.width : m.height) ?? 1600,
        alt: meta[file]?.alt ?? memorial.name,
        caption: meta[file]?.caption ?? "",
        focus: meta[file]?.focus ?? [0.5, 0.3],
        details: meta[file]?.details ?? [],
      };
    }),
  );

  const named = (n: string) => photos.find((p) => p.src.includes(`/bilal/${n}.`));
  return {
    photos,
    hero: named("hero") ?? photos[0] ?? null,
    portrait: named("portrait") ?? photos[0] ?? null,
  };
}
