import { create } from "zustand";

export type Motion = "full" | "calm";

/** Values that change every frame live outside React. */
export const stage = {
  hero: 0, // 0..1 through the opening scene
  finale: 0, // 0..1 through the closing scene
  inFinale: false,
  drag: 0, // radians the visitor has turned the Quran
  pointerX: 0,
  pointerY: 0,
};

type StageState = {
  /** Whether this device can draw the 3D scene, or shows a still picture instead. */
  drawing: "wait" | "3d" | "still";
  setDrawing: (d: StageState["drawing"]) => void;
  motion: Motion;
  setMotion: (m: Motion) => void;
  /** The canvas is only drawn while one of its two scenes is on screen. */
  visible: boolean;
  setVisible: (v: boolean) => void;
  /** null follows the scroll; true/false is the visitor's own choice. */
  bookOpen: boolean | null;
  setBookOpen: (v: boolean | null) => void;
  spread: number;
  setSpread: (n: number) => void;
  /** Which page a phone is looking at: 0 the right one, 1 the left one. */
  side: 0 | 1;
  setSide: (s: 0 | 1) => void;
};

export const useStage = create<StageState>((set) => ({
  drawing: "wait",
  setDrawing: (drawing) => set({ drawing }),
  motion: "calm",
  setMotion: (motion) => {
    document.documentElement.dataset.motion = motion;
    set({ motion });
  },
  visible: true,
  setVisible: (visible) => set((s) => (s.visible === visible ? s : { visible })),
  bookOpen: null,
  setBookOpen: (bookOpen) => set({ bookOpen }),
  spread: 0,
  setSpread: (spread) => set({ spread }),
  side: 0,
  setSide: (side) => set({ side }),
}));
