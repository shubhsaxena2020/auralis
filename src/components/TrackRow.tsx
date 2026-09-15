"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import { Heart, MoreHorizontal, Pause, Play, Plus } from "lucide-react";
import type { Track } from "@/lib/types";
import { getAlbum, getArtist } from "@/lib/demo-data";
import { coverDataUri } from "@/lib/cover";
import { usePlayerStore } from "@/stores/player-store";
import { useLibraryStore } from "@/stores/library-store";
import { useLibraryHydrated } from "@/lib/use-library-hydrated";
import { useDismiss } from "@/lib/use-dismiss";

function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${s}`;
}

type Props = {
  track: Track;
  index: number;
  showAlbum?: boolean;
  onPlay: () => void;
  onRemove?: () => void;
};

export function TrackRow({ track, index, showAlbum, onPlay, onRemove }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useDismiss(menuRef, menuOpen, closeMenu);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const hydrated = useLibraryHydrated();
  const isLikedRaw = useLibraryStore((s) => s.isLiked(track.id));
  const isLiked = hydrated && isLikedRaw;
  const toggleLike = useLibraryStore((s) => s.toggleLike);
  const artist = getArtist(track.artistId);
  const album = getAlbum(track.albumId);
  const isCurrent = currentTrackId === track.id;
  const playable = track.source.verified;

  return (
    <div
      role="button"
      aria-disabled={!playable}
      tabIndex={playable ? 0 : -1}
      onClick={() => {
        if (!playable) return;
        if (isCurrent) togglePlay();
        else onPlay();
      }}
      onKeyDown={(e) => {
        if (!playable || (e.key !== "Enter" && e.key !== " ")) return;
        // A real <button> activates on Space too; this row plays that role,
        // and the global Space shortcut now deliberately defers to it.
        e.preventDefault();
        if (isCurrent) togglePlay();
        else onPlay();
      }}
      className={`group grid grid-cols-[24px_1fr_auto_auto] items-center gap-3 rounded-[var(--radius-sm)] px-2 py-2 ${
        track.dateAdded ? "sm:grid-cols-[24px_40px_1fr_auto_auto_auto]" : "sm:grid-cols-[24px_40px_1fr_auto_auto]"
      } ${isCurrent ? "bg-[var(--surface-elevated)]" : playable ? "hover:bg-[var(--surface-elevated)]" : "opacity-50"}`}
    >
      <div className="flex w-6 items-center justify-center text-sm text-[var(--text-muted)]">
        <span className="group-hover:hidden">{isCurrent && isPlaying ? "♪" : index + 1}</span>
        {playable && (
          <span className="hidden group-hover:block">
            {isCurrent && isPlaying ? <Pause size={14} /> : <Play size={14} />}
          </span>
        )}
      </div>
      <div className="hidden h-10 w-10 shrink-0 overflow-hidden rounded-[4px] sm:block">
        <Image src={coverDataUri(album?.coverSeed ?? track.id)} alt="" width={40} height={40} unoptimized />
      </div>
      <div className="min-w-0">
        <p className={`truncate text-sm font-medium ${isCurrent ? "text-[var(--accent)]" : "text-[var(--text-primary)]"}`}>
          {track.title}
          {track.source.provider === "youtube" && playable && (
            <span className="ml-2 rounded-[4px] bg-[var(--surface-elevated)] px-1.5 py-0.5 align-middle text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              YouTube
            </span>
          )}
        </p>
        <p className="truncate text-xs text-[var(--text-secondary)]">
          {playable ? (
            <>
              {artist?.name}
              {showAlbum && album ? ` · ${album.title}` : ""}
            </>
          ) : (
            "Source not matched yet"
          )}
        </p>
      </div>
      {track.dateAdded && <span className="hidden truncate text-xs text-[var(--text-secondary)] sm:block">{track.dateAdded}</span>}
      <button
        type="button"
        aria-label={isLiked ? "Unlike" : "Like"}
        aria-pressed={isLiked}
        onClick={(e) => {
          e.stopPropagation();
          toggleLike(track.id);
        }}
        className="-m-2 p-2 text-[var(--text-secondary)] hover:text-[var(--accent)]"
      >
        <Heart size={16} fill={isLiked ? "var(--accent)" : "none"} color={isLiked ? "var(--accent)" : "currentColor"} />
      </button>
      <div ref={menuRef} className="relative flex items-center gap-3 justify-self-end">
        <span className="text-xs tabular-nums text-[var(--text-secondary)]">{formatDuration(track.duration)}</span>
        <button
          type="button"
          aria-label="More options"
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((v) => !v);
          }}
          className="-m-2 p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <MoreHorizontal size={18} />
        </button>
        {menuOpen && (
          <div
            role="menu"
            onClick={(e) => e.stopPropagation()}
            className="absolute right-0 top-6 z-20 w-48 animate-fade-in rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)] p-1 text-sm shadow-xl"
          >
            <button
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-left hover:bg-[var(--surface)]"
              onClick={() => {
                addToQueue(track.id);
                setMenuOpen(false);
              }}
            >
              <Plus size={14} /> Add to queue
            </button>
            <button
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-left hover:bg-[var(--surface)]"
              onClick={() => {
                toggleLike(track.id);
                setMenuOpen(false);
              }}
            >
              <Heart size={14} /> {isLiked ? "Remove from Liked" : "Save to Liked Songs"}
            </button>
            {artist && (
              <Link
                role="menuitem"
                href={`/artist/${artist.id}`}
                className="block rounded-[var(--radius-sm)] px-3 py-2 hover:bg-[var(--surface)]"
                onClick={() => setMenuOpen(false)}
              >
                Go to artist
              </Link>
            )}
            {album && (
              <Link
                role="menuitem"
                href={`/album/${album.id}`}
                className="block rounded-[var(--radius-sm)] px-3 py-2 hover:bg-[var(--surface)]"
                onClick={() => setMenuOpen(false)}
              >
                Go to album
              </Link>
            )}
            {onRemove && (
              <button
                role="menuitem"
                className="block w-full rounded-[var(--radius-sm)] px-3 py-2 text-left text-[var(--danger)] hover:bg-[var(--surface)]"
                onClick={() => {
                  onRemove();
                  setMenuOpen(false);
                }}
              >
                Remove from this playlist
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
