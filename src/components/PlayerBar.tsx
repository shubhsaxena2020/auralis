"use client";

import Image from "next/image";
import {
  Heart,
  ListMusic,
  Maximize2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react";
import { usePlayerStore } from "@/stores/player-store";
import { useLibraryStore } from "@/stores/library-store";
import { getAlbum, getArtist, getTrack } from "@/lib/demo-data";
import { coverDataUri } from "@/lib/cover";
import { CAPABILITIES } from "@/lib/types";

function formatTime(sec: number) {
  if (!Number.isFinite(sec)) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${s}`;
}

export function PlayerBar() {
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
  const setQueueOpen = usePlayerStore((s) => s.setQueueOpen);
  const queueOpen = usePlayerStore((s) => s.queueOpen);
  const setNowPlayingOpen = usePlayerStore((s) => s.setNowPlayingOpen);
  const isLiked = useLibraryStore((s) => s.isLiked(currentTrackId ?? ""));
  const toggleLike = useLibraryStore((s) => s.toggleLike);

  const track = currentTrackId ? getTrack(currentTrackId) : null;
  const artist = track ? getArtist(track.artistId) : null;
  const album = track ? getAlbum(track.albumId) : null;
  const caps = CAPABILITIES[track?.source.provider ?? "demo"];
  const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  const RepeatIcon = repeatMode === "one" ? Repeat1 : Repeat;

  return (
    <div
      className="fixed inset-x-0 bottom-[var(--mobile-nav-height)] z-20 h-[var(--player-height-mobile)] border-t border-[var(--border)] bg-[var(--surface)] md:relative md:bottom-auto md:h-[var(--player-height)] md:border-t-0"
    >
      <div className="hidden h-full items-center gap-4 px-4 md:flex">
        {/* Left: track info */}
        <div className="flex w-1/4 min-w-[180px] items-center gap-3">
          {track && album ? (
            <>
              <Image src={coverDataUri(album.coverSeed)} alt="" width={56} height={56} className="rounded-[6px]" unoptimized />
              <div className="min-w-0">
                <p data-testid="now-playing-title" className="truncate text-sm font-medium text-[var(--text-primary)]">
                  {track.title}
                </p>
                <p className="truncate text-xs text-[var(--text-secondary)]">{artist?.name}</p>
              </div>
              <button
                type="button"
                aria-label={isLiked ? "Unlike" : "Like"}
                aria-pressed={isLiked}
                onClick={() => toggleLike(track.id)}
                className="ml-2 text-[var(--text-secondary)] hover:text-[var(--accent)]"
              >
                <Heart size={18} fill={isLiked ? "var(--accent)" : "none"} color={isLiked ? "var(--accent)" : "currentColor"} />
              </button>
            </>
          ) : (
            <p className="text-sm text-[var(--text-muted)]">Nothing playing</p>
          )}
        </div>

        {/* Center: transport */}
        <div className="flex flex-1 flex-col items-center gap-2">
          <div className="flex items-center gap-4">
            <button type="button" aria-label="Shuffle" aria-pressed={shuffleOn} onClick={toggleShuffle} className={shuffleOn ? "text-[var(--accent)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"}>
              <Shuffle size={18} />
            </button>
            <button type="button" aria-label="Previous" onClick={previous} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
              <SkipBack size={20} fill="currentColor" />
            </button>
            <button
              type="button"
              aria-label={isPlaying ? "Pause" : "Play"}
              onClick={togglePlay}
              disabled={!currentTrackId}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--text-primary)] text-[var(--bg)] disabled:opacity-40"
            >
              {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
            </button>
            <button type="button" aria-label="Next" onClick={next} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
              <SkipForward size={20} fill="currentColor" />
            </button>
            <button
              type="button"
              aria-label={`Repeat: ${repeatMode}`}
              aria-pressed={repeatMode !== "off"}
              onClick={cycleRepeat}
              className={repeatMode !== "off" ? "text-[var(--accent)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"}
            >
              <RepeatIcon size={18} />
            </button>
          </div>
          <div className="flex w-full max-w-md items-center gap-2">
            <span className="w-10 text-right text-xs tabular-nums text-[var(--text-secondary)]">{formatTime(progress)}</span>
            <input
              type="range"
              aria-label="Seek"
              aria-valuetext={`${formatTime(progress)} of ${formatTime(duration)}`}
              min={0}
              max={duration || 0}
              value={progress}
              onChange={(e) => seek(Number(e.target.value))}
              className="h-1 flex-1 cursor-pointer accent-[var(--accent)]"
              disabled={!currentTrackId}
            />
            <span className="w-10 text-xs tabular-nums text-[var(--text-secondary)]">{formatTime(duration)}</span>
          </div>
        </div>

        {/* Right: queue + volume */}
        <div className="flex w-1/4 min-w-[180px] items-center justify-end gap-3">
          <button
            type="button"
            aria-label="Queue"
            aria-pressed={queueOpen}
            onClick={() => setQueueOpen(!queueOpen)}
            className={queueOpen ? "text-[var(--accent)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"}
          >
            <ListMusic size={18} />
          </button>
          {caps.canSetVolume && (
            <>
              <button type="button" aria-label={muted ? "Unmute" : "Mute"} onClick={toggleMute} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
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
                className="h-1 w-24 cursor-pointer accent-[var(--accent)]"
              />
            </>
          )}
          <button type="button" aria-label="Expand now playing" onClick={() => setNowPlayingOpen(true)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            <Maximize2 size={18} />
          </button>
        </div>
      </div>

      {/* Mobile mini player */}
      <button
        type="button"
        onClick={() => currentTrackId && setNowPlayingOpen(true)}
        disabled={!currentTrackId}
        className="flex h-full w-full items-center gap-3 px-3 md:hidden"
        aria-label="Open now playing"
      >
        {track && album ? (
          <Image src={coverDataUri(album.coverSeed)} alt="" width={40} height={40} className="rounded-[4px]" unoptimized />
        ) : (
          <div className="h-10 w-10 rounded-[4px] bg-[var(--surface-elevated)]" />
        )}
        <div className="min-w-0 flex-1 text-left">
          <p className="truncate text-sm font-medium text-[var(--text-primary)]">{track?.title ?? "Nothing playing"}</p>
          <p className="truncate text-xs text-[var(--text-secondary)]">{artist?.name}</p>
        </div>
        <span
          role="button"
          aria-label={isPlaying ? "Pause" : "Play"}
          tabIndex={0}
          onClick={(e) => {
            e.stopPropagation();
            togglePlay();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.stopPropagation();
              togglePlay();
            }
          }}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--text-primary)] text-[var(--bg)]"
        >
          {isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}
        </span>
        <span
          role="button"
          aria-label="Next"
          tabIndex={0}
          onClick={(e) => {
            e.stopPropagation();
            next();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.stopPropagation();
              next();
            }
          }}
          className="p-1 text-[var(--text-secondary)]"
        >
          <SkipForward size={20} fill="currentColor" />
        </span>
      </button>
    </div>
  );
}
