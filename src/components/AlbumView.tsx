"use client";

import Link from "next/link";
import { Heart, Play, Shuffle } from "lucide-react";
import { EntityHeader } from "@/components/EntityHeader";
import { TrackRow } from "@/components/TrackRow";
import { getAlbum, getArtist, getTrack } from "@/lib/demo-data";
import { usePlayerStore } from "@/stores/player-store";
import { useLibraryStore } from "@/stores/library-store";

export function AlbumView({ albumId }: { albumId: string }) {
  const album = getAlbum(albumId);
  const playContext = usePlayerStore((s) => s.playContext);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const shuffleOn = usePlayerStore((s) => s.shuffle);
  const isSaved = useLibraryStore((s) => s.isAlbumSaved(albumId));
  const toggleSaveAlbum = useLibraryStore((s) => s.toggleSaveAlbum);

  if (!album) {
    return <p className="pt-8 text-[var(--text-secondary)]">This album isn&rsquo;t available.</p>;
  }
  const artist = getArtist(album.artistId);
  const tracks = album.trackIds.map(getTrack).filter((t): t is NonNullable<typeof t> => !!t);
  const totalMin = Math.round(tracks.reduce((sum, t) => sum + t.duration, 0) / 60);

  return (
    <div className="flex flex-col gap-6 pt-4">
      <EntityHeader
        type="Album"
        title={album.title}
        subtitle={`${artist?.name ?? ""} · ${album.year} · ${tracks.length} songs, ${totalMin} min`}
        coverSeed={album.coverSeed}
      />
      <div className="flex items-center gap-4">
        <button
          type="button"
          aria-label={`Play ${album.title}`}
          onClick={() => playContext(tracks[0].id, album.trackIds, { type: "album", id: album.id })}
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
            playContext(tracks[0].id, album.trackIds, { type: "album", id: album.id });
          }}
          className="text-[var(--text-secondary)] hover:text-[var(--accent)]"
        >
          <Shuffle size={22} />
        </button>
        <button
          type="button"
          aria-label={isSaved ? "Remove from your library" : "Save to your library"}
          aria-pressed={isSaved}
          onClick={() => toggleSaveAlbum(album.id)}
          className="text-[var(--text-secondary)] hover:text-[var(--accent)]"
        >
          <Heart size={24} fill={isSaved ? "var(--accent)" : "none"} color={isSaved ? "var(--accent)" : "currentColor"} />
        </button>
      </div>
      <div className="flex flex-col">
        {tracks.map((t, i) => (
          <TrackRow key={t.id} track={t} index={i} onPlay={() => playContext(t.id, album.trackIds, { type: "album", id: album.id })} />
        ))}
      </div>
      {artist && (
        <p className="text-sm text-[var(--text-secondary)]">
          More from{" "}
          <Link href={`/artist/${artist.id}`} className="font-medium text-[var(--text-primary)] hover:underline">
            {artist.name}
          </Link>
        </p>
      )}
    </div>
  );
}
