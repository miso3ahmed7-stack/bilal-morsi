import * as THREE from "three";
import { arabicNumber, getPage, hasBasmala, plainName } from "@/lib/quran";

export const PAGE_W = 1024;
export const PAGE_H = 1434;

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
};

export const fontFamily = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

function toTexture(c: HTMLCanvasElement, color = true) {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ------------------------------ ornament ------------------------------ */

/** Khatam lattice: eight-pointed stars that touch at their tips, leaving crosses between them. */
function khatam(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, cell: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const nx = Math.ceil(w / cell / 2) + 1;
  const ny = Math.ceil(h / cell / 2) + 1;
  for (let i = -nx; i <= nx; i++)
    for (let j = -ny; j <= ny; j++) star8(ctx, x + w / 2 + i * cell, y + h / 2 + j * cell, cell / 2);
  ctx.restore();
}

function star8(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, fill = false) {
  const inner = r * 0.765;
  ctx.beginPath();
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8;
    const rr = k % 2 ? inner : r;
    ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.closePath();
  if (fill) ctx.fill();
  else ctx.stroke();
}

function petals(ctx: CanvasRenderingContext2D, cx: number, cy: number, r0: number, r1: number, n: number, stroke = false) {
  for (let i = 0; i < n; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i / n) * Math.PI * 2);
    const w = ((Math.PI * (r0 + r1)) / n) * 0.62;
    const m = (r0 + r1) / 2;
    ctx.beginPath();
    ctx.moveTo(0, -r0);
    ctx.bezierCurveTo(w, -m + (r1 - r0) * 0.25, w * 0.7, -m - (r1 - r0) * 0.2, 0, -r1);
    ctx.bezierCurveTo(-w * 0.7, -m - (r1 - r0) * 0.2, -w, -m + (r1 - r0) * 0.25, 0, -r0);
    if (stroke) ctx.stroke();
    else ctx.fill();
    ctx.restore();
  }
}

/* -------------------------------- cover ------------------------------- */

export function makeCover() {
  const W = PAGE_W;
  const H = PAGE_H;
  const display = fontFamily("--font-display");

  /** Draws the tooling once per map, so colour, metal and relief line up exactly. */
  const tool = (ctx: CanvasRenderingContext2D, gold: string, blind: string, leather: string) => {
    ctx.strokeStyle = blind;
    ctx.lineWidth = 3;
    khatam(ctx, 150, 150, W - 300, H - 300, 112);

    ctx.strokeStyle = gold;
    ctx.fillStyle = gold;
    ctx.lineWidth = 9;
    ctx.strokeRect(46, 46, W - 92, H - 92);
    ctx.lineWidth = 3;
    ctx.strokeRect(66, 66, W - 132, H - 132);
    ctx.lineWidth = 4;
    ctx.strokeRect(138, 138, W - 276, H - 276);

    // Border band of stars
    const step = (W - 204) / 14;
    for (let i = 0; i <= 14; i++)
      for (const y of [102, H - 102]) star8(ctx, 102 + i * step, y, 22, i % 2 === 0);
    const n = 20;
    const vstep = (H - 204) / n;
    for (let i = 1; i < n; i++) for (const x of [102, W - 102]) star8(ctx, x, 102 + i * vstep, 22, i % 2 === 0);

    // Corner pieces
    for (const [x, y] of [[138, 138], [W - 138, 138], [138, H - 138], [W - 138, H - 138]]) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(138, 138, W - 276, H - 276);
      ctx.clip();
      ctx.fillStyle = leather;
      ctx.beginPath();
      ctx.arc(x, y, 208, 0, 7);
      ctx.fill();
      ctx.fillStyle = gold;
      petals(ctx, x, y, 128, 206, 24);
      ctx.lineWidth = 5;
      for (const r of [120, 104]) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 7);
        ctx.stroke();
      }
      petals(ctx, x, y, 22, 96, 16);
      ctx.restore();
    }

    // Central shamsa
    const cx = W / 2;
    const cy = H / 2;
    ctx.fillStyle = leather;
    ctx.beginPath();
    ctx.arc(cx, cy, 338, 0, 7);
    ctx.fill();
    ctx.fillStyle = gold;
    petals(ctx, cx, cy, 262, 336, 32);
    ctx.lineWidth = 3;
    petals(ctx, cx, cy, 262, 352, 16, true);
    ctx.lineWidth = 7;
    for (const r of [256, 240]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, 7);
      ctx.stroke();
    }
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 206, 0, 7);
    ctx.stroke();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      star8(ctx, cx + Math.cos(a) * 223, cy + Math.sin(a) * 223, 11, true);
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.direction = "rtl";
    ctx.font = `700 122px ${display}`;
    ctx.fillText("القرآن", cx, cy - 2);
    ctx.fillText("الكريم", cx, cy + 124);
  };

  const grain = (ctx: CanvasRenderingContext2D, amount: number) => {
    const img = ctx.getImageData(0, 0, W, H);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = (Math.random() - 0.5) * amount;
      img.data[i] += v;
      img.data[i + 1] += v;
      img.data[i + 2] += v;
    }
    ctx.putImageData(img, 0, 0);
  };

  const [c, cc] = canvas(W, H);
  cc.fillStyle = "#0b4030";
  cc.fillRect(0, 0, W, H);
  tool(cc, "#d0a354", "#0f5440", "#0a3a2b");
  grain(cc, 10);

  // Green channel is roughness, blue is metalness.
  const [m, mc] = canvas(W, H);
  mc.fillStyle = "rgb(0,150,0)";
  mc.fillRect(0, 0, W, H);
  tool(mc, "rgb(0,84,255)", "rgb(0,120,0)", "rgb(0,150,0)");

  const [b, bc] = canvas(W, H);
  bc.fillStyle = "#808080";
  bc.fillRect(0, 0, W, H);
  tool(bc, "#4c4c4c", "#606060", "#808080");
  grain(bc, 34);

  return { map: toTexture(c), orm: toTexture(m, false), bump: toTexture(b, false) };
}

/* -------------------------------- wood -------------------------------- */

export function makeWood() {
  const S = 512;
  const rnd = new Float32Array(256 * 256).map(() => Math.random());
  const noise = (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const at = (a: number, b: number) => rnd[(a & 255) + (b & 255) * 256];
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * sx;
    const bot = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * sx;
    return top + (bot - top) * sy;
  };
  const [c, ctx] = canvas(S, S);
  const [b, bctx] = canvas(S, S);
  const img = ctx.createImageData(S, S);
  const bmp = bctx.createImageData(S, S);
  const dark = [42, 19, 9];
  const light = [128, 72, 36];
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const warp = noise(x * 0.006, y * 0.02) * 9;
      const ring = 0.5 + 0.5 * Math.sin((y * 0.05 + warp) * 2.4);
      const fibre = noise(x * 0.02, y * 0.9);
      const pore = noise(x * 0.05, y * 1.7) > 0.86 ? 0.35 : 0;
      const v = Math.max(0, 0.12 + ring * 0.24 + fibre * 0.5 - pore);
      const i = (x + y * S) * 4;
      for (let k = 0; k < 3; k++) {
        img.data[i + k] = dark[k] + (light[k] - dark[k]) * v;
        bmp.data[i + k] = 90 + v * 120;
      }
      img.data[i + 3] = bmp.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  bctx.putImageData(bmp, 0, 0);
  const map = toTexture(c);
  const bump = toTexture(b, false);
  for (const t of [map, bump]) {
    t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
    t.repeat.set(0.7, 0.7);
  }
  return { map, bump };
}

/** Gilded leaf edges: thousands of hairlines. */
export function makeEdges() {
  const [c, ctx] = canvas(64, 256);
  ctx.fillStyle = "#c9a566";
  ctx.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y++) {
    ctx.fillStyle = `rgba(${Math.random() > 0.5 ? "70,45,15" : "255,236,190"},${Math.random() * 0.4})`;
    ctx.fillRect(0, y, 64, 1);
  }
  return toTexture(c);
}

/* -------------------------------- pages ------------------------------- */

const WAQF_ONLY = /^[\u06D6-\u06DC\u06DF-\u06ED]+$/;

function words(text: string) {
  const out: string[] = [];
  for (const w of text.split(/\s+/)) {
    if (WAQF_ONLY.test(w) && out.length) out[out.length - 1] += " " + w;
    else out.push(w);
  }
  return out;
}

const pages = new Map<number, Promise<THREE.CanvasTexture>>();

export function pageTexture(page: number) {
  let p = pages.get(page);
  if (!p) {
    p = drawPage(page);
    p.catch(() => pages.delete(page));
    pages.set(page, p);
  }
  return p;
}

async function drawPage(page: number) {
  const quran = fontFamily("--font-quran");
  const naskh = fontFamily("--font-amiri");
  const [{ parts, basmala }] = await Promise.all([
    getPage(page),
    document.fonts.load(`40px ${quran}`, "بسم"),
    document.fonts.load(`700 40px ${naskh}`, "سورة"),
  ]);

  const [c, ctx] = canvas(PAGE_W, PAGE_H);
  const W = PAGE_W;
  const H = PAGE_H;
  const GOLD = "#a87f35";
  const GREEN = "#0d4a38";

  const paper = ctx.createLinearGradient(0, 0, W, 0);
  paper.addColorStop(0, "#efe3c6");
  paper.addColorStop(0.5, "#f7eed8");
  paper.addColorStop(1, "#efe3c6");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);

  // Illuminated frame. The first two pages carry a wider one, as in printed copies.
  const m = 48;
  const band = page <= 2 ? 104 : 46;
  ctx.fillStyle = GREEN;
  ctx.fillRect(m, m, W - 2 * m, H - 2 * m);
  ctx.strokeStyle = "#d3ad62";
  ctx.lineWidth = 2.5;
  khatam(ctx, m, m, W - 2 * m, H - 2 * m, page <= 2 ? 52 : 46);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 8;
  ctx.strokeRect(m, m, W - 2 * m, H - 2 * m);
  ctx.fillStyle = paper;
  ctx.fillRect(m + band, m + band, W - 2 * (m + band), H - 2 * (m + band));
  ctx.strokeRect(m + band, m + band, W - 2 * (m + band), H - 2 * (m + band));

  const pad = m + band + 30;
  const x0 = pad;
  const x1 = W - pad;
  const width = x1 - x0;
  const top = m + band + 24;
  const bottom = H - m - band - 24;
  const HEAD = 84;

  ctx.direction = "rtl";
  ctx.textBaseline = "middle";

  const blocks = parts.map((p) => ({
    ...p,
    words: p.ayahs.flatMap((a) => [...words(a.t), `\u06DD${arabicNumber(a.n)}`]),
  }));

  const breakLines = (list: string[], size: number) => {
    ctx.font = `${size}px ${quran}`;
    const space = size * 0.24;
    const lines: { w: string[]; width: number }[] = [];
    let line: string[] = [];
    let used = 0;
    for (const w of list) {
      const ww = ctx.measureText(w).width;
      if (line.length && used + space + ww > width) {
        lines.push({ w: line, width: used });
        line = [];
        used = 0;
      }
      used += (line.length ? space : 0) + ww;
      line.push(w);
    }
    if (line.length) lines.push({ w: line, width: used });
    return lines;
  };

  const LEAD = 1.95;
  const measure = (size: number) =>
    blocks.reduce(
      (sum, b) =>
        sum +
        (b.starts ? HEAD + 14 + (hasBasmala(b.surah.n) ? size * LEAD : 0) : 0) +
        breakLines(b.words, size).length * size * LEAD,
      0,
    );
  let size = 62;
  while (size > 20 && measure(size) > bottom - top) size -= 1;

  let y = top + Math.max(0, (bottom - top - measure(size)) / 2);
  for (const b of blocks) {
    if (b.starts) {
      ctx.fillStyle = GREEN;
      ctx.fillRect(x0, y, width, HEAD);
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 5;
      ctx.strokeRect(x0 + 6, y + 6, width - 12, HEAD - 12);
      ctx.fillStyle = "#ecd39a";
      ctx.textAlign = "center";
      ctx.font = `700 44px ${naskh}`;
      ctx.fillText(`سورة ${plainName(b.surah.name)}`, W / 2, y + HEAD / 2 + 2);
      for (const sx of [x0 + 60, x1 - 60]) star8(ctx, sx, y + HEAD / 2, 22, true);
      y += HEAD + 14;
      if (hasBasmala(b.surah.n)) {
        ctx.fillStyle = "#1c140a";
        ctx.font = `${size}px ${quran}`;
        ctx.fillText(basmala, W / 2, y + (size * LEAD) / 2);
        y += size * LEAD;
      }
    }
    const lines = breakLines(b.words, size);
    ctx.textAlign = "right";
    lines.forEach((l, i) => {
      const last = i === lines.length - 1;
      const natural = size * 0.24;
      const gap = !last && l.w.length > 1 ? (width - (l.width - natural * (l.w.length - 1))) / (l.w.length - 1) : natural;
      const lineWidth = l.width + (gap - natural) * (l.w.length - 1);
      let x = last ? W / 2 + lineWidth / 2 : x1;
      for (const w of l.w) {
        ctx.fillStyle = w.startsWith("\u06DD") ? GOLD : "#1c140a";
        ctx.fillText(w, x, y + (size * LEAD) / 2);
        x -= ctx.measureText(w).width + gap;
      }
      y += size * LEAD;
    });
  }
  return toTexture(c);
}
