import * as THREE from "three";
import { spreads } from "@/config/memorial";

/* The files are drawn once by /bake (see README). The browser decodes them off the main thread. */

function load(name: string, color = true) {
  const loader = new THREE.ImageBitmapLoader();
  loader.setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" });
  return loader.loadAsync(`/assets/scene/tex/${name}.webp`).then((image) => {
    const t = new THREE.Texture(image as unknown as HTMLImageElement);
    t.flipY = false; // already flipped while decoding
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });
}

const pages = new Map<number, Promise<THREE.Texture>>();

export function pageTexture(page: number) {
  let p = pages.get(page);
  if (!p) {
    p = load(`page-${page}`);
    p.catch(() => pages.delete(page));
    pages.set(page, p);
  }
  return p;
}

async function loadCore() {
  const first = spreads[0].right;
  const [map, orm, bump, wood, woodBump, edges, right, left] = await Promise.all([
    load("cover"),
    load("cover-orm", false),
    load("cover-bump", false),
    load("wood"),
    load("wood-bump", false),
    load("edges"),
    pageTexture(first),
    pageTexture(first + 1),
  ]);
  for (const t of [wood, woodBump]) {
    t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
    t.repeat.set(0.7, 0.7);
  }
  return { cover: { map, orm, bump }, wood: { map: wood, bump: woodBump }, edges, right, left };
}

let core: ReturnType<typeof loadCore> | undefined;
/** Everything the first picture needs, loaded once. */
export const coreTextures = () => (core ??= loadCore());