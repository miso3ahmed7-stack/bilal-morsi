"use client";

import { useState } from "react";
import { spreads } from "@/config/memorial";
import { drawPage, fontFamily, makeCover, makeEdges, makeWood } from "./draw";

/** Development tool: draws the textures once and saves them, so visitors never wait for the drawing. */
export function Bake() {
  const [log, setLog] = useState<string[]>([]);
  const say = (s: string) => setLog((l) => [...l, s]);

  const run = async () => {
    const save = async (name: string, canvas: HTMLCanvasElement) => {
      const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/png"));
      const r = await fetch(`/bake/save?name=${name}`, { method: "POST", body: blob });
      if (!r.ok) throw new Error(name);
      say(`${name} ${await r.text()}`);
    };
    try {
      await document.fonts.load(`700 40px ${fontFamily("--font-display")}`, "القرآن");
      const cover = makeCover();
      await save("cover", cover.map);
      await save("cover-orm", cover.orm);
      await save("cover-bump", cover.bump);
      const wood = makeWood();
      await save("wood", wood.map);
      await save("wood-bump", wood.bump);
      await save("edges", makeEdges());
      for (const { right } of spreads) {
        await save(`page-${right}`, await drawPage(right));
        await save(`page-${right + 1}`, await drawPage(right + 1));
      }
      say("تم");
    } catch (e) {
      say(`خطأ: ${e}`);
    }
  };

  return (
    <main className="wrap py-20">
      <button type="button" id="bake" className="btn btn-gold" onClick={run}>
        ارسم صور المشهد واحفظها
      </button>
      <pre id="log">{log.join("\n")}</pre>
    </main>
  );
}