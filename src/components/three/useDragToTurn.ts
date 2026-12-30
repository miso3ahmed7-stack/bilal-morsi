"use client";

import { useRef, type PointerEvent } from "react";
import { stage } from "@/store/stage";

const LIMIT = 0.75;

/** Horizontal drags turn the Quran a little; vertical ones stay with the page scroll. */
export function useDragToTurn() {
  const last = useRef<number | null>(null);
  const end = () => (last.current = null);
  return {
    onPointerDown: (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("button, a")) return;
      last.current = e.clientX;
    },
    onPointerMove: (e: PointerEvent) => {
      if (last.current === null) return;
      if (e.pointerType === "mouse" && !e.buttons) return void end();
      stage.drag = Math.max(-LIMIT, Math.min(LIMIT, stage.drag + (e.clientX - last.current) * 0.004));
      last.current = e.clientX;
    },
    onPointerUp: end,
    onPointerCancel: end,
    onPointerLeave: end,
  };
}
