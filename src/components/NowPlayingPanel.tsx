"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ChevronDown,
  Heart,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { usePlayerStore } from "@/stores/player-store";
import { useLibraryStore } from "@/stores/library-store";
import { getAlbum, getArtist, getTrack } from "@/lib/demo-data";
import { coverDataUri } from "@/lib/cover";
import { CAPABILITIES } from "@/lib/types";
import { YouTubePlayer } from "./YouTubePlayer";

function formatTime(sec: number) {
  if (!Number.isFinite(sec)) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${s}`;
}

function QueueList() {
  const contextCursorId = usePlayerStore((s) => s.contextCursorId);
  const manualQueue = usePlayerStore((s) => s.manualQueue);
  const contextQueue = usePlayerStore((s) => s.contextQueue);
  const shuffleOn = usePlayerStore((s) => s.shuffle);
  const shuffledQueue = usePlayerStore((s) => s.shuffledQueue);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const clearQueue = usePlayerStore((s) => s.clearQueue);
  const playContext = usePlayerStore((s) => s.playContext);
  const context = usePlayerStore((s) => s.context);

  const order = shuffleOn ? shuffledQueue : contextQueue;
  const idx = order.indexOf(contextCursorId ?? "");
  const upNext = idx >= 0 ? order.slice(idx + 1) : [];

  return (
    <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-4 pb-4">
      {manualQueue.length > 0 && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Next up in queue</h3>
            <button type="button" onClick={clearQueue} className="flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--danger)]">
              <Trash2 size={12} /> Clear
            </button>
          </div>
          <ul className="flex flex-col gap-1">
            {manualQueue.map((id, i) => {
              const t = getTrack(id);
              if (!t) return null;
              return (
                <li key={`${id}-${i}`} className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 hover:bg-[var(--surface-elevated)]">
                  <span className="truncate text-sm text-[var(--text-primary)]">{t.title}</span>
                  <button
                    type="button"
                    aria-label="Remove from queue"
                    onClick={() => removeFromQueue(i)}
                    className="-m-2 p-2 text-[var(--text-muted)] hover:text-[var(--danger)]"
                  >
                    <X size={14} />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <div>
        <h3 className="mb-2 text-sm font-semibold text-[var(--text-primary)]">Next from queue</h3>
        <ul className="flex flex-col gap-1">
          {upNext.length === 0 && <li className="px-2 text-sm text-[var(--text-muted)]">Queue is empty.</li>}
          {upNext.map((id) => {
            const t = getTrack(id);
            if (!t) return null;
            const artist = getArtist(t.artistId);
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => playContext(id, contextQueue, context)}
                  className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2 py-2 text-left hover:bg-[var(--surface-elevated)]"
                >
                  <span className="truncate text-sm text-[var(--text-primary)]">{t.title}</span>
                  <span className="truncate text-xs text-[var(--text-secondary)]">{artist?.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function NowPlayingContent() {
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const progress = usePlayerStore((s) => s.progress);
  const duration = usePlayerStore((s) => s.duration);
  const shuffleOn = usePlayerStore((s) => s.shuffle);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const volume = usePlayerStore((s) => s.volume);
  const muted = usePlayerStore((s) => s.muted);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const next = usePlayerStore((s) => s.next);
  const previous = usePlayerStore((s) => s.previous);
  const seek = usePlayerStore((s) => s.seek);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const isLiked = useLibraryStore((s) => s.isLiked(currentTrackId ?? ""));
  const toggleLike = useLibraryStore((s) => s.toggleLike);

  if (!currentTrackId) {
    return <p className="px-4 pt-8 text-center text-sm text-[var(--text-muted)]">Nothing playing right now. Pick a song to get started.</p>;
  }
  const track = getTrack(currentTrackId);
  if (!track) return null;
  const artist = getArtist(track.artistId);
  const album = getAlbum(track.albumId);
  const caps = CAPABILITIES[track.source.provider];
  const isYouTube = track.source.provider === "youtube";
  const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  const RepeatIcon = repeatMode === "one" ? Repeat1 : Repeat;

  return (
    <div className="flex flex-1 flex-col items-center gap-6 overflow-y-auto px-6 pb-6">
      {isYouTube ? (
        <YouTubePlayer key={track.source.id} videoId={track.source.id} />
      ) : (
        <div className="relative aspect-square w-full max-w-xs overflow-hidden rounded-[var(--radius-lg)] shadow-2xl">
          <Image src={coverDataUri(album?.coverSeed ?? track.id, 500)} alt="" fill sizes="360px" className="object-cover" unoptimized />
        </div>
      )}
      <div className="w-full max-w-xs">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-[var(--text-primary)]">{track.title}</p>
            {artist && (
              <Link href={`/artist/${artist.id}`} className="truncate text-sm text-[var(--text-secondary)] hover:underline">
                {artist.name}
              </Link>
            )}
          </div>
          <button
            type="button"
            aria-label={isLiked ? "Unlike" : "Like"}
            onClick={() => toggleLike(track.id)}
            className="-m-2 shrink-0 p-2 text-[var(--text-secondary)] hover:text-[var(--accent)]"
          >
            <Heart size={22} fill={isLiked ? "var(--accent)" : "none"} color={isLiked ? "var(--accent)" : "currentColor"} />
          </button>
        </div>
        {caps.externalAttributionRequired && track.source.attribution && (
          <p className="mt-1 text-xs text-[var(--text-muted)]">Playback via YouTube · {track.source.attribution}</p>
        )}

        {caps.canSeek && (
          <div className="mt-4 flex items-center gap-2">
            <span className="w-9 text-right text-xs tabular-nums text-[var(--text-secondary)]">{formatTime(progress)}</span>
            <input
              type="range"
              aria-label="Seek"
              aria-valuetext={`${formatTime(progress)} of ${formatTime(duration)}`}
              min={0}
              max={duration || 0}
              value={progress}
              onChange={(e) => seek(Number(e.target.value))}
              className="h-1 flex-1 cursor-pointer accent-[var(--accent)]"
            />
            <span className="w-9 text-xs tabular-nums text-[var(--text-secondary)]">{formatTime(duration)}</span>
          </div>
        )}

        <div className="mt-4 flex items-center justify-center gap-5">
          <button
            type="button"
            aria-label="Shuffle"
            aria-pressed={shuffleOn}
            onClick={toggleShuffle}
            className={`-m-2 p-2 ${shuffleOn ? "text-[var(--accent)]" : "text-[var(--text-secondary)]"}`}
          >
            <Shuffle size={20} />
          </button>
          <button type="button" aria-label="Previous" onClick={previous} className="-m-2 p-2 text-[var(--text-primary)]">
            <SkipBack size={24} fill="currentColor" />
          </button>
          <button
            type="button"
            aria-label={isPlaying ? "Pause" : "Play"}
            onClick={togglePlay}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--text-primary)] text-[var(--bg)]"
          >
            {isPlaying ? <Pause size={26} fill="currentColor" /> : <Play size={26} fill="currentColor" className="ml-1" />}
          </button>
          <button type="button" aria-label="Next" onClick={next} className="-m-2 p-2 text-[var(--text-primary)]">
            <SkipForward size={24} fill="currentColor" />
          </button>
          <button
            type="button"
            aria-label={`Repeat: ${repeatMode}`}
            aria-pressed={repeatMode !== "off"}
            onClick={cycleRepeat}
            className={`-m-2 p-2 ${repeatMode !== "off" ? "text-[var(--accent)]" : "text-[var(--text-secondary)]"}`}
          >
            <RepeatIcon size={20} />
          </button>
        </div>

        {caps.canSetVolume && (
          <div className="mt-4 flex items-center justify-center gap-2">
            <button type="button" aria-label={muted ? "Unmute" : "Mute"} onClick={toggleMute} className="-m-2 p-2 text-[var(--text-secondary)]">
              <VolumeIcon size={18} />
            </button>
            <input
              type="range"
              aria-label="Volume"
              min={0}
              max={1}
              step={0.01}
              value={muted ? 0 : volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="h-1 w-32 cursor-pointer accent-[var(--accent)]"
            />
          </div>
        )}
      </div>
      {album && !isYouTube && (
        <div className="w-full max-w-xs rounded-[var(--radius-md)] bg-[var(--surface-elevated)] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">About the album</p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {album.title} · {album.year || "Reference track"}
          </p>
        </div>
      )}
    </div>
  );
}

export function NowPlayingPanel() {
  const open = usePlayerStore((s) => s.nowPlayingOpen);
  const queueOpen = usePlayerStore((s) => s.queueOpen);
  const setOpen = usePlayerStore((s) => s.setNowPlayingOpen);
  const setQueueOpen = usePlayerStore((s) => s.setQueueOpen);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);

  const showDesktop = open || queueOpen;
  const desktopTab: "playing" | "queue" = open ? "playing" : "queue";

  const close = () => {
    // Closing this panel would hide a YouTube embed while it's still
    // "playing" — pause first rather than let audio continue behind a
    // player the user can no longer see.
    const track = currentTrackId ? getTrack(currentTrackId) : null;
    if (track?.source.provider === "youtube" && isPlaying) setIsPlaying(false);
    setOpen(false);
    setQueueOpen(false);
  };

  return (
    <>
      {/* Desktop docked panel */}
      {showDesktop && (
        <aside className="hidden w-[360px] shrink-0 flex-col border-l border-[var(--border)] bg-[var(--bg)] md:flex" aria-label="Now playing panel">
          <div className="flex items-center justify-between p-4">
            <div className="flex gap-1 rounded-full bg-[var(--surface)] p-1">
              <button
                type="button"
                onClick={() => {
                  setOpen(true);
                  setQueueOpen(false);
                }}
                className={`rounded-full px-3 py-1 text-xs font-medium ${desktopTab === "playing" ? "bg-[var(--surface-elevated)] text-[var(--text-primary)]" : "text-[var(--text-secondary)]"}`}
              >
                Now Playing
              </button>
              <button
                type="button"
                onClick={() => {
                  setQueueOpen(true);
                  setOpen(false);
                }}
                className={`rounded-full px-3 py-1 text-xs font-medium ${desktopTab === "queue" ? "bg-[var(--surface-elevated)] text-[var(--text-primary)]" : "text-[var(--text-secondary)]"}`}
              >
                Queue
              </button>
            </div>
            <button type="button" aria-label="Close panel" onClick={close} className="-m-2 p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
              <X size={18} />
            </button>
          </div>
          {desktopTab === "playing" ? <NowPlayingContent /> : <QueueList />}
        </aside>
      )}

      {/* Mobile full-screen sheet. Driven by the same open/queueOpen flags as
          the desktop panel (mutually exclusive at the store level) so it
          stays reachable — and on the right tab — even after a resize. */}
      {(open || queueOpen) && (
        <div className="fixed inset-0 z-40 flex flex-col bg-[var(--bg)] md:hidden">
          <div className="flex items-center justify-between p-4 pt-[max(1rem,env(safe-area-inset-top))]">
            <button type="button" aria-label="Close now playing" onClick={close} className="-m-2 p-2 text-[var(--text-primary)]">
              <ChevronDown size={26} />
            </button>
            <div className="flex gap-1 rounded-full bg-[var(--surface)] p-1">
              <button
                type="button"
                onClick={() => setOpen(true)}
                className={`rounded-full px-3 py-1 text-xs font-medium ${desktopTab === "playing" ? "bg-[var(--surface-elevated)] text-[var(--text-primary)]" : "text-[var(--text-secondary)]"}`}
              >
                Now Playing
              </button>
              <button
                type="button"
                onClick={() => setQueueOpen(true)}
                className={`rounded-full px-3 py-1 text-xs font-medium ${desktopTab === "queue" ? "bg-[var(--surface-elevated)] text-[var(--text-primary)]" : "text-[var(--text-secondary)]"}`}
              >
                Queue
              </button>
            </div>
            <span className="w-[26px]" />
          </div>
          {desktopTab === "playing" ? <NowPlayingContent /> : <QueueList />}
        </div>
      )}
    </>
  );
}
