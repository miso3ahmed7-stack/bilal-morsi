// Downloads the Quran (Tanzil Uthmani text) and checks it, letter by letter,
// against a second independent source (Quran.com) before writing anything.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const out = path.join(import.meta.dirname, "..", "public", "quran");
const get = async (u) => {
  const r = await fetch(u);
  if (!r.ok) throw new Error(`${r.status} ${u}`);
  return r.json();
};

const [tanzil, qcom] = await Promise.all([
  get("https://api.alquran.cloud/v1/quran/quran-uthmani"),
  get("https://api.quran.com/api/v4/quran/verses/uthmani"),
]);

// Compare the consonantal skeleton only: the two editions encode vowel marks
// and small letters differently, but the letters themselves must be identical.
const skeleton = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0671\u0622\u0623\u0625]/g, "\u0627")
    .replace(/\u06CC/g, "\u0649")
    .replace(/\u064A/g, "\u0649")
    .replace(/[^\u0627-\u063A\u0641-\u0649]/g, "");

const reference = new Map(qcom.verses.map((v) => [v.verse_key, v.text_uthmani]));
const basmala = tanzil.data.surahs[0].ayahs[0].text.replace(/^\uFEFF/, "").trim();
const basmalaSkeleton = skeleton(basmala);

let total = 0;
const mismatches = [];
const index = [];
const files = [];

for (const s of tanzil.data.surahs) {
  const ayahs = s.ayahs.map((a) => {
    let text = a.text.replace(/^\uFEFF/, "").trim();
    if (a.numberInSurah === 1 && s.number !== 1 && s.number !== 9) {
      const words = text.split(/\s+/);
      if (skeleton(words.slice(0, 4).join("")) !== basmalaSkeleton)
        throw new Error(`No basmala prefix in surah ${s.number}`);
      text = words.slice(4).join(" ");
    }
    total++;
    const key = `${s.number}:${a.numberInSurah}`;
    // The only two places where the editions differ in spelling. Quran.com
    // follows the Madinah Mushaf here, so its spelling is used.
    if (key === "12:39" || key === "12:41") text = text.replace("صَىٰحِبَىِ", "صَٰحِبَىِ");
    if (skeleton(text) !== skeleton(reference.get(key) ?? "")) mismatches.push([key, text, reference.get(key)]);
    return { n: a.numberInSurah, t: text, p: a.page };
  });
  const name = s.name.replace(/^\S+\s+/, "").trim();
  index.push({ n: s.number, name, count: ayahs.length, type: s.revelationType === "Meccan" ? "مكية" : "مدنية", page: ayahs[0].p });
  files.push([s.number, { n: s.number, name, ayahs }]);
}

console.log({ surahs: index.length, total, mismatches: mismatches.length });
for (const m of mismatches.slice(0, 12)) console.log(m);
if (total !== 6236 || index.length !== 114) throw new Error("Wrong verse count, nothing written");
if (mismatches.length && !process.argv.includes("--force")) throw new Error("Sources disagree, nothing written");

await mkdir(out, { recursive: true });
await Promise.all(files.map(([n, d]) => writeFile(path.join(out, `${n}.json`), JSON.stringify(d))));
await writeFile(path.join(out, "index.json"), JSON.stringify({ basmala, surahs: index }));
console.log("written", basmala);
