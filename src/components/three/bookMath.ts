/**
 * Cross-section geometry of the Mushaf resting in the V of the rehal.
 * Everything is 2D (x, y) around the hinge; the book extends along z.
 * The left half never moves. Being an Arabic book, its front cover opens to the right.
 */
export const THETA = (25 * Math.PI) / 180; // slope of the rehal arms
export const W = 1.5;
export const H = 2.1;
export const T = 0.3; // all the leaves together
export const COVER = 0.032;

export type V2 = [number, number];
export type Side = { u: V2; n: V2; base: V2; t: number };
export type Pose = { left: Side; right: Side; gutter: V2; open: number };

const add = (a: V2, b: V2, k = 1): V2 => [a[0] + b[0] * k, a[1] + b[1] * k];
const mix = (a: V2, b: V2, k: number): V2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

export function pose(open: number, readFraction: number): Pose {
  // Never fully one-sided: both pages must stay easy to read, even at the very first one.
  const tR = T * (0.3 + 0.4 * readFraction);
  const tL = T - tR;
  const uL: V2 = [-Math.cos(THETA), Math.sin(THETA)];
  const nL: V2 = [Math.sin(THETA), Math.cos(THETA)];
  const phi = Math.PI - THETA + (2 * THETA - Math.PI) * open;
  const uR: V2 = [Math.cos(phi), Math.sin(phi)];
  const nR: V2 = [-Math.sin(phi), Math.cos(phi)];
  const lift = T * (1 - open) * (1 - open * 0.4);
  const gutterOpen: V2 = [0, (T / 2 / Math.cos(THETA)) * 0.86];
  return {
    left: { u: uL, n: nL, base: [0, 0], t: tL },
    right: { u: uR, n: nR, base: [nL[0] * lift, nL[1] * lift], t: tR },
    gutter: mix([nL[0] * tL, nL[1] * tL], gutterOpen, open),
    open,
  };
}

export const SEG = 30;

/** The page surface: rises out of the gutter, rolls over, then lies flat. */
export function surface(p: Pose, side: Side): V2[] {
  const { u, n, base, t } = side;
  const o = p.open;
  const reach = 0.32 * W;
  const g = p.gutter;
  const flat = (s: number) => add(add(base, u, s), n, t);
  const a = flat(reach);
  const c1 = add(add(g, u, 0.07), [0, 1], 0.07 * o);
  const c2 = add(add(a, u, -0.3), n, 0.035 * o);
  const pts: V2[] = [];
  const bend = Math.round(SEG * 0.55);
  for (let i = 0; i <= bend; i++) {
    const k = i / bend;
    const q = 1 - k;
    pts.push([
      q * q * q * g[0] + 3 * q * q * k * c1[0] + 3 * q * k * k * c2[0] + k * k * k * a[0],
      q * q * q * g[1] + 3 * q * q * k * c1[1] + 3 * q * k * k * c2[1] + k * k * k * a[1],
    ]);
  }
  for (let i = 1; i <= SEG - bend; i++) pts.push(flat(reach + ((W - reach) * i) / (SEG - bend)));
  return even(pts);
}

/** Equal steps along the curve, so the letters keep their true width where the page bends. */
function even(pts: V2[]): V2[] {
  const at = arc(pts);
  let j = 1;
  return pts.map((_, i) => {
    const s = i / (pts.length - 1);
    while (j < pts.length - 1 && at[j] < s) j++;
    return mix(pts[j - 1], pts[j], (s - at[j - 1]) / (at[j] - at[j - 1]));
  });
}

/** Bends one leaf between its two resting shapes, the free edge trailing behind the gutter. */
export function leafCurve(from: V2[], to: V2[], progress: number, lift: number): V2[] {
  const out: V2[] = [[from[0][0], from[0][1] + lift]];
  for (let i = 1; i <= SEG; i++) {
    const s = i / SEG;
    const angle = (c: V2[]) => Math.atan2(c[i][1] - c[i - 1][1], c[i][0] - c[i - 1][0]);
    const len = (c: V2[]) => Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]);
    const raw = Math.min(1, Math.max(0, progress * 1.45 - 0.45 * s));
    const k = raw * raw * (3 - 2 * raw);
    const a = angle(from) + (angle(to) - angle(from)) * k;
    const l = len(from) + (len(to) - len(from)) * k;
    const prev = out[i - 1];
    out.push([prev[0] + Math.cos(a) * l, prev[1] + Math.sin(a) * l]);
  }
  return out;
}

export const arc = (pts: V2[]) => {
  const d = [0];
  for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return d.map((x) => x / d[d.length - 1]);
};
