"use client";

import { Play, UserCheck, UserPlus } from "lucide-react";
import { MediaCard } from "@/components/MediaCard";
import { TrackRow } from "@/components/TrackRow";
import { artistAlbums, artistTopTracks, getArtist, tracks as allTracks } from "@/lib/demo-data";
import { coverDataUri } from "@/lib/cover";
import { usePlayerStore } from "@/stores/player-store";
import { useLibraryStore } from "@/stores/library-store";

export function ArtistView({ artistId }: { artistId: string }) {
  const artist = getArtist(artistId);
  const playContext = usePlayerStore((s) => s.playContext);
  const isFollowed = useLibraryStore((s) => s.isArtistFollowed(artistId));
  const toggleFollow = useLibraryStore((s) => s.toggleFollowArtist);

  if (!artist) {
    return <p className="pt-8 text-[var(--text-secondary)]">This artist isn&rsquo;t available.</p>;
  }
  const topTracks = artistTopTracks(artistId, 5);
  const discography = artistAlbums(artistId);
  const relatedArtists = allTracks
    .map((t) => t.artistId)
    .filter((id, i, arr) => id !== artistId && arr.indexOf(id) === i)
    .slice(0, 6);

  return (
    <div className="flex flex-col gap-8 pt-4">
      <div
        className="relative -mx-4 flex h-56 items-end bg-cover bg-center p-6 sm:-mx-6 sm:h-72"
        style={{ backgroundImage: `linear-gradient(to top, var(--bg), transparent 65%), url(${coverDataUri(artist.coverSeed, 800)})` }}
      >
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{artist.name}</h1>
          <p className="text-sm text-[var(--text-secondary)]">{artist.genre} · Demo artist</p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          aria-label={`Play ${artist.name}`}
          onClick={() => playContext(topTracks[0].id, topTracks.map((t) => t.id), { type: "artist", id: artistId })}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
          disabled={topTracks.length === 0}
        >
          <Play size={24} fill="currentColor" className="ml-1" />
        </button>
        <button
          type="button"
          aria-pressed={isFollowed}
          onClick={() => toggleFollow(artistId)}
          className="flex items-center gap-2 rounded-full border border-[var(--border)] px-4 py-2 text-sm font-medium hover:border-[var(--text-secondary)]"
        >
          {isFollowed ? <UserCheck size={16} /> : <UserPlus size={16} />}
          {isFollowed ? "Following" : "Follow"}
        </button>
      </div>

      <section>
        <h2 className="mb-2 text-lg font-semibold">Popular</h2>
        <div className="flex flex-col">
          {topTracks.map((t, i) => (
            <TrackRow key={t.id} track={t} index={i} onPlay={() => playContext(t.id, topTracks.map((x) => x.id), { type: "artist", id: artistId })} />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Discography</h2>
        <div className="no-scrollbar flex gap-1 overflow-x-auto">
          {discography.map((a) => (
            <MediaCard key={a.id} href={`/album/${a.id}`} title={a.title} subtitle={String(a.year)} coverSeed={a.coverSeed} />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Fans also like</h2>
        <div className="no-scrollbar flex gap-1 overflow-x-auto">
          {relatedArtists.map((id) => {
            const a = getArtist(id);
            if (!a) return null;
            return <MediaCard key={a.id} href={`/artist/${a.id}`} title={a.name} subtitle={a.genre} coverSeed={a.coverSeed} round />;
          })}
        </div>
      </section>

      <section className="rounded-[var(--radius-md)] bg-[var(--surface-elevated)] p-4">
        <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-[var(--text-muted)]">About</h2>
        <p className="text-sm text-[var(--text-secondary)]">{artist.bio}</p>
      </section>
    </div>
  );
}
