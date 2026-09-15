"use client";

import { Play, Shuffle } from "lucide-react";
import { EntityHeader } from "@/components/EntityHeader";
import { TrackRow } from "@/components/TrackRow";
import { getTrack } from "@/lib/demo-data";
import { usePlayerStore } from "@/stores/player-store";
import { useLibraryStore } from "@/stores/library-store";
import { useLibraryHydrated } from "@/lib/use-library-hydrated";

export default function LikedSongsPage() {
  const hydrated = useLibraryHydrated();
  const likedTrackIds = useLibraryStore((s) => s.likedTrackIds);
  const playContext = usePlayerStore((s) => s.playContext);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const shuffleOn = usePlayerStore((s) => s.shuffle);

  const trackIds = hydrated ? likedTrackIds : [];
  const trackList = trackIds.map(getTrack).filter((t): t is NonNullable<typeof t> => !!t);

  return (
    <div className="flex flex-col gap-6 pt-4">
      <EntityHeader type="Playlist" title="Liked Songs" subtitle={`${trackList.length} songs`} coverSeed="liked" />
      {trackList.length > 0 && (
        <div className="flex items-center gap-4">
          <button
            type="button"
            aria-label="Play Liked Songs"
            onClick={() => playContext(trackList[0].id, trackIds, { type: "liked", id: "liked" })}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
          >
            <Play size={24} fill="currentColor" className="ml-1" />
          </button>
          <button
            type="button"
            aria-label="Shuffle play"
            aria-pressed={shuffleOn}
            onClick={() => {
              if (!shuffleOn) toggleShuffle();
              playContext(trackList[0].id, trackIds, { type: "liked", id: "liked" });
            }}
            className="text-[var(--text-secondary)] hover:text-[var(--accent)]"
          >
            <Shuffle size={22} />
          </button>
        </div>
      )}
      {trackList.length > 0 && (
        <div className="hidden grid-cols-[24px_40px_1fr_auto_auto_auto] items-center gap-3 border-b border-[var(--border)] px-2 pb-2 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)] sm:grid">
          <span>#</span>
          <span />
          <span>Title</span>
          <span>Date added</span>
          <span />
          <span>Duration</span>
        </div>
      )}
      <div className="flex flex-col">
        {trackList.length === 0 && <p className="text-[var(--text-secondary)]">Songs you like will appear here.</p>}
        {trackList.map((t, i) => (
          <TrackRow key={t.id} track={t} index={i} showAlbum onPlay={() => playContext(t.id, trackIds, { type: "liked", id: "liked" })} />
        ))}
      </div>
    </div>
  );
}
