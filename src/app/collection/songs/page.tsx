"use client";

import { useMemo, useState } from "react";
import { ArrowDownAZ, ArrowUpAZ, Play } from "lucide-react";
import { TrackRow } from "@/components/TrackRow";
import { getAlbum, getArtist, tracks } from "@/lib/demo-data";
import { usePlayerStore } from "@/stores/player-store";

type SortKey = "title" | "artist" | "album" | "added" | "duration";

function labelFor(key: SortKey) {
  return key === "title" ? "Title" : key === "artist" ? "Artist" : key === "album" ? "Album" : key === "added" ? "Date added" : "Duration";
}

export default function AllSongsPage() {
  const [sortKey, setSortKey] = useState<SortKey>("added");
  const [ascending, setAscending] = useState(false);
  const playContext = usePlayerStore((s) => s.playContext);

  const sortedTracks = useMemo(() => {
    return [...tracks].sort((a, b) => {
      const aArtist = getArtist(a.artistId)?.name ?? "";
      const bArtist = getArtist(b.artistId)?.name ?? "";
      const aAlbum = getAlbum(a.albumId)?.title ?? "";
      const bAlbum = getAlbum(b.albumId)?.title ?? "";
      const value = sortKey === "title"
        ? a.title.localeCompare(b.title)
        : sortKey === "artist"
          ? aArtist.localeCompare(bArtist)
          : sortKey === "album"
            ? aAlbum.localeCompare(bAlbum)
            : sortKey === "added"
              ? (a.dateAddedTimestamp ?? 0) - (b.dateAddedTimestamp ?? 0)
              : a.duration - b.duration;
      return ascending ? value : -value;
    });
  }, [ascending, sortKey]);

  function sortBy(key: SortKey) {
    if (sortKey === key) setAscending((value) => !value);
    else {
      setSortKey(key);
      setAscending(key === "title" || key === "artist" || key === "album");
    }
  }

  const queueIds = sortedTracks.map((track) => track.id);

  return (
    <div className="flex flex-col gap-6 pt-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Catalog</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">All Songs</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">Every track currently available in Auralis · {tracks.length} songs</p>
        </div>
        <button
          type="button"
          aria-label="Play All Songs"
          onClick={() => sortedTracks[0] && playContext(sortedTracks[0].id, queueIds, { type: "search", id: "all-songs" })}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
        >
          <Play size={20} fill="currentColor" className="ml-0.5" />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
        <span>Sort by</span>
        {(["artist", "album"] as SortKey[]).map((key) => (
          <button key={key} type="button" onClick={() => sortBy(key)} className="rounded-full border border-[var(--border)] px-3 py-1 hover:text-[var(--text-primary)]">
            {labelFor(key)} {sortKey === key ? (ascending ? "↑" : "↓") : ""}
          </button>
        ))}
      </div>

      <div className="hidden grid-cols-[24px_40px_1fr_auto_auto_auto] items-center gap-3 border-b border-[var(--border)] px-2 pb-2 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)] sm:grid">
        <span>#</span>
        <span />
        <button type="button" onClick={() => sortBy("title")} aria-label="Sort by Title" className="inline-flex items-center gap-1 text-left hover:text-[var(--text-primary)]">
          Title {sortKey === "title" && (ascending ? <ArrowUpAZ size={13} /> : <ArrowDownAZ size={13} />)}
        </button>
        <span>Date added</span>
        <span />
        <button type="button" onClick={() => sortBy("duration")} aria-label="Sort by Duration" className="inline-flex items-center gap-1 justify-self-end hover:text-[var(--text-primary)]">
          Duration {sortKey === "duration" && (ascending ? <ArrowUpAZ size={13} /> : <ArrowDownAZ size={13} />)}
        </button>
      </div>

      <div className="flex flex-col">
        {sortedTracks.map((track, index) => (
          <TrackRow
            key={track.id}
            track={track}
            index={index}
            showAlbum
            onPlay={() => playContext(track.id, queueIds, { type: "search", id: "all-songs" })}
          />
        ))}
      </div>
    </div>
  );
}
