"use client";

import { useEffect, useState } from "react";
import { MediaCard } from "@/components/MediaCard";
import { HorizontalShelf } from "@/components/HorizontalShelf";
import { albums, artists, categories, getAlbum, getTrack, playlists } from "@/lib/demo-data";
import { usePlayerStore } from "@/stores/player-store";
import { useLibraryStore } from "@/stores/library-store";
import { useLibraryHydrated } from "@/lib/use-library-hydrated";

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export default function HomePage() {
  const hydrated = useLibraryHydrated();
  const playContext = usePlayerStore((s) => s.playContext);
  const recentlyPlayed = useLibraryStore((s) => s.recentlyPlayed);
  // Time-of-day greeting depends on the visitor's local clock, which the
  // server can't know at prerender time, so it's rendered after mount only.
  const [timeGreeting, setTimeGreeting] = useState<string | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clock reading can't be known during SSR
    setTimeGreeting(greeting());
  }, []);

  const recentTracks = hydrated ? recentlyPlayed.map(getTrack).filter((t): t is NonNullable<typeof t> => !!t) : [];

  function playAlbum(albumId: string) {
    const album = getAlbum(albumId);
    if (!album) return;
    playContext(album.trackIds[0], album.trackIds, { type: "album", id: albumId });
  }
  function playPlaylist(playlistId: string) {
    const pl = playlists.find((p) => p.id === playlistId);
    if (!pl || pl.trackIds.length === 0) return;
    playContext(pl.trackIds[0], pl.trackIds, { type: "playlist", id: playlistId });
  }

  return (
    <div className="flex flex-col gap-8 pt-4">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{timeGreeting ?? "Welcome back"}</h1>

      {recentTracks.length > 0 && (
        <HorizontalShelf title="Continue Listening">
          {recentTracks.slice(0, 8).map((t) => {
            const album = getAlbum(t.albumId);
            return (
              <MediaCard
                key={t.id}
                href={album ? `/album/${album.id}` : "#"}
                title={t.title}
                subtitle={album?.title ?? ""}
                coverSeed={album?.coverSeed ?? t.id}
                onPlay={() => playContext(t.id, [t.id], { type: "none", id: "" })}
              />
            );
          })}
        </HorizontalShelf>
      )}

      <HorizontalShelf title="Made for You">
        {playlists.slice(0, 6).map((p) => (
          <MediaCard key={p.id} href={`/playlist/${p.id}`} title={p.title} subtitle={p.description} coverSeed={p.coverSeed} onPlay={() => playPlaylist(p.id)} />
        ))}
      </HorizontalShelf>

      <HorizontalShelf title="Popular Right Now">
        {albums.slice(0, 8).map((a) => {
          const artist = artists.find((ar) => ar.id === a.artistId);
          return <MediaCard key={a.id} href={`/album/${a.id}`} title={a.title} subtitle={artist?.name ?? ""} coverSeed={a.coverSeed} onPlay={() => playAlbum(a.id)} />;
        })}
      </HorizontalShelf>

      <HorizontalShelf title="Browse by Mood">
        {categories.map((c) => (
          <MediaCard key={c.id} href={`/playlist/${c.playlistIds[0]}`} title={c.title} subtitle="Category" coverSeed={c.coverSeed} />
        ))}
      </HorizontalShelf>

      <HorizontalShelf title="Artists to Follow">
        {artists.map((a) => (
          <MediaCard key={a.id} href={`/artist/${a.id}`} title={a.name} subtitle={a.genre} coverSeed={a.coverSeed} round />
        ))}
      </HorizontalShelf>
    </div>
  );
}
