export type Ayah = { n: number; t: string; p: number };
export type SurahInfo = { n: number; name: string; count: number; type: string; page: number };
export type Surah = { n: number; name: string; ayahs: Ayah[] };
export type QuranIndex = { basmala: string; surahs: SurahInfo[] };
export type PagePart = { surah: SurahInfo; ayahs: Ayah[]; starts: boolean };

export const LAST_PAGE = 604;

const cache = new Map<string, Promise<unknown>>();
function load<T>(url: string): Promise<T> {
  let hit = cache.get(url);
  if (!hit) {
    hit = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      return r.json();
    });
    hit.catch(() => cache.delete(url));
    cache.set(url, hit);
  }
  return hit as Promise<T>;
}

export const getIndex = () => load<QuranIndex>("/quran/index.json");
export const getSurah = (n: number) => load<Surah>(`/quran/${n}.json`);

/** One page of the Madinah Mushaf, split by surah. */
export async function getPage(page: number): Promise<{ basmala: string; parts: PagePart[] }> {
  const { surahs, basmala } = await getIndex();
  const onPage = surahs.filter((s, i) => s.page <= page && (surahs[i + 1]?.page ?? LAST_PAGE) >= page);
  const parts = await Promise.all(
    onPage.map(async (surah) => {
      const ayahs = (await getSurah(surah.n)).ayahs.filter((a) => a.p === page);
      return { surah, ayahs, starts: ayahs[0]?.n === 1 };
    }),
  );
  return { basmala, parts: parts.filter((p) => p.ayahs.length) };
}

export const arabicNumber = (n: number) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);

/** Surah names come vowelled from the source; interface labels use the plain spelling. */
export const plainName = (s: string) => s.replace(/ٱ/g, "ا").replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0653]/g, "");

export const hasBasmala = (surah: number) => surah !== 1 && surah !== 9;
