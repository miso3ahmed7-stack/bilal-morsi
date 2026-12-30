import { create } from "zustand";
import { reciters } from "@/config/memorial";
import { getPage, hasBasmala, LAST_PAGE } from "@/lib/quran";

type Item = { surah: number; ayah: number; basmala?: boolean };

type PlayerState = {
  page: number;
  reciter: string;
  current: Item | null;
  playing: boolean;
  error: boolean;
  setPage: (p: number) => void;
  setReciter: (id: string) => void;
  toggle: () => void;
  playFrom: (surah: number, ayah: number) => void;
  stop: () => void;
};

let audio: HTMLAudioElement | null = null;
let queue: Item[] = [];
let position = 0;
let run = 0; // cancels work that belongs to an earlier press

const pad = (n: number) => String(n).padStart(3, "0");
const url = (reciter: string, it: Item) =>
  `https://everyayah.com/data/${reciter}/${it.basmala ? "001001" : pad(it.surah) + pad(it.ayah)}.mp3`;

async function queueFor(page: number): Promise<Item[]> {
  const { parts } = await getPage(page);
  return parts.flatMap(({ surah, ayahs, starts }) => [
    ...(starts && hasBasmala(surah.n) ? [{ surah: surah.n, ayah: 1, basmala: true }] : []),
    ...ayahs.map((a) => ({ surah: surah.n, ayah: a.n })),
  ]);
}

export const usePlayer = create<PlayerState>((set, get) => {
  const start = async (id: number) => {
    const item = queue[position];
    if (!item || id !== run) return;
    audio ??= new Audio();
    audio.onended = async () => {
      if (id !== run) return;
      position++;
      if (position < queue.length) return start(id);
      const next = get().page + 1;
      if (next > LAST_PAGE) return get().stop();
      try {
        const q = await queueFor(next);
        if (id !== run) return;
        queue = q;
        position = 0;
        set({ page: next });
        start(id);
      } catch {
        if (id === run) set({ playing: false, error: true });
      }
    };
    audio.onerror = () => id === run && set({ playing: false, error: true });
    audio.src = url(get().reciter, item);
    set({ current: item, playing: true, error: false });
    // Warm the next verse so the recitation flows without gaps.
    if (queue[position + 1]) new Audio(url(get().reciter, queue[position + 1])).preload = "auto";
    try {
      await audio.play();
    } catch (e) {
      if (id === run && (e as Error).name !== "AbortError") set({ playing: false, error: true });
    }
  };

  const stop = () => {
    run++;
    audio?.pause();
    set({ playing: false, current: null });
  };

  return {
    page: 1,
    reciter: reciters[0].id,
    current: null,
    playing: false,
    error: false,
    stop,
    setPage: (p) => {
      stop();
      set({ page: Math.min(LAST_PAGE, Math.max(1, p)), error: false });
    },
    setReciter: (reciter) => {
      set({ reciter });
      if (get().playing) start(++run);
      else set({ current: null });
    },
    toggle: async () => {
      const { playing, current, page, error } = get();
      if (playing) {
        audio?.pause();
        set({ playing: false });
        return;
      }
      if (current && audio && !error) {
        set({ playing: true });
        audio.play().catch(() => set({ playing: false, error: true }));
        return;
      }
      const id = ++run;
      try {
        queue = await queueFor(page);
        position = 0;
        start(id);
      } catch {
        set({ error: true });
      }
    },
    playFrom: async (surah, ayah) => {
      const id = ++run;
      try {
        queue = await queueFor(get().page);
        position = Math.max(0, queue.findIndex((q) => q.surah === surah && q.ayah === ayah && !q.basmala));
        start(id);
      } catch {
        set({ error: true });
      }
    },
  };
});
