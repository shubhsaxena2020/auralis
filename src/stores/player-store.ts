import { create } from "zustand";
import type { QueueSourceContext, RepeatMode } from "@/lib/types";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type PlayerState = {
  currentTrackId: string | null;
  context: QueueSourceContext;
  contextQueue: string[];
  shuffledQueue: string[];
  manualQueue: string[];
  history: string[];
  isPlaying: boolean;
  progress: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  error: string | null;
  queueOpen: boolean;
  nowPlayingOpen: boolean;

  playContext: (trackId: string, queueIds: string[], context: QueueSourceContext) => void;
  togglePlay: () => void;
  setIsPlaying: (v: boolean) => void;
  next: () => void;
  previous: () => void;
  setProgress: (t: number) => void;
  setDuration: (t: number) => void;
  seekRequest: number | null;
  seek: (t: number) => void;
  clearSeekRequest: () => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  addToQueue: (trackId: string) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;
  setError: (e: string | null) => void;
  setQueueOpen: (v: boolean) => void;
  setNowPlayingOpen: (v: boolean) => void;
  onTrackEnded: () => void;
};

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentTrackId: null,
  context: { type: "none", id: "" },
  contextQueue: [],
  shuffledQueue: [],
  manualQueue: [],
  history: [],
  isPlaying: false,
  progress: 0,
  duration: 0,
  volume: 0.8,
  muted: false,
  shuffle: false,
  repeatMode: "off",
  error: null,
  queueOpen: false,
  nowPlayingOpen: false,
  seekRequest: null,

  playContext: (trackId, queueIds, context) => {
    const { shuffle: isShuffled, currentTrackId, history } = get();
    const nextHistory = currentTrackId ? [...history, currentTrackId].slice(-50) : history;
    set({
      currentTrackId: trackId,
      contextQueue: queueIds,
      shuffledQueue: isShuffled ? shuffle(queueIds.filter((id) => id !== trackId)) : [],
      context,
      isPlaying: true,
      progress: 0,
      error: null,
      history: nextHistory,
    });
  },

  togglePlay: () => set((s) => ({ isPlaying: s.currentTrackId ? !s.isPlaying : false })),
  setIsPlaying: (v) => set({ isPlaying: v }),

  next: () => {
    const s = get();
    if (s.manualQueue.length > 0) {
      const [head, ...rest] = s.manualQueue;
      set({
        currentTrackId: head,
        manualQueue: rest,
        history: s.currentTrackId ? [...s.history, s.currentTrackId].slice(-50) : s.history,
        isPlaying: true,
        progress: 0,
      });
      return;
    }
    const order = s.shuffle ? s.shuffledQueue : s.contextQueue;
    const idx = order.indexOf(s.currentTrackId ?? "");
    let nextId: string | null = null;
    if (idx >= 0 && idx < order.length - 1) {
      nextId = order[idx + 1];
    } else if (s.repeatMode === "context" && order.length > 0) {
      nextId = order[0];
    }
    if (!nextId) {
      set({ isPlaying: false, progress: 0 });
      return;
    }
    set({
      currentTrackId: nextId,
      history: s.currentTrackId ? [...s.history, s.currentTrackId].slice(-50) : s.history,
      isPlaying: true,
      progress: 0,
    });
  },

  previous: () => {
    const s = get();
    if (s.progress > 3) {
      set({ seekRequest: 0, progress: 0 });
      return;
    }
    const prevId = s.history[s.history.length - 1];
    if (!prevId) {
      set({ seekRequest: 0, progress: 0 });
      return;
    }
    set({
      currentTrackId: prevId,
      history: s.history.slice(0, -1),
      isPlaying: true,
      progress: 0,
    });
  },

  onTrackEnded: () => {
    const s = get();
    if (s.repeatMode === "one") {
      set({ seekRequest: 0, progress: 0, isPlaying: true });
      return;
    }
    get().next();
  },

  setProgress: (t) => set({ progress: t }),
  setDuration: (t) => set({ duration: t }),
  seek: (t) => set({ seekRequest: t, progress: t }),
  clearSeekRequest: () => set({ seekRequest: null }),
  setVolume: (v) => set({ volume: v, muted: v === 0 }),
  toggleMute: () => set((s) => ({ muted: !s.muted })),
  toggleShuffle: () =>
    set((s) => ({
      shuffle: !s.shuffle,
      shuffledQueue: !s.shuffle ? shuffle(s.contextQueue.filter((id) => id !== s.currentTrackId)) : [],
    })),
  cycleRepeat: () =>
    set((s) => ({
      repeatMode: s.repeatMode === "off" ? "context" : s.repeatMode === "context" ? "one" : "off",
    })),
  addToQueue: (trackId) => set((s) => ({ manualQueue: [...s.manualQueue, trackId] })),
  removeFromQueue: (index) =>
    set((s) => ({ manualQueue: s.manualQueue.filter((_, i) => i !== index) })),
  clearQueue: () => set({ manualQueue: [] }),
  setError: (e) => set({ error: e }),
  setQueueOpen: (v) => set({ queueOpen: v }),
  setNowPlayingOpen: (v) => set({ nowPlayingOpen: v }),
}));
