"use client";

import { useEffect, useMemo, useState } from "react";
import { HorizontalShelf } from "@/components/HorizontalShelf";
import { MediaCard } from "@/components/MediaCard";
import { demoPlaylists, getAlbum, getArtist, getTrack, tracks } from "@/lib/demo-data";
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
  const recentlyPlayedAt = useLibraryStore((s) => s.recentlyPlayedAt);
  const likedTrackIds = useLibraryStore((s) => s.likedTrackIds);
  const userPlaylists = useLibraryStore((s) => s.userPlaylists);
  const [timeGreeting, setTimeGreeting] = useState<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clock reading can't be known during SSR
    setTimeGreeting(greeting());
  }, []);

  const recentTracks = useMemo(() => {
    if (!hydrated) return [];
    return recentlyPlayed
      .map((id, index) => ({ track: getTrack(id), index }))
      .filter((item): item is { track: NonNullable<ReturnType<typeof getTrack>>; index: number } => !!item.track)
      .sort((a, b) => {
        const aTime = recentlyPlayedAt[a.track.id] ? Date.parse(recentlyPlayedAt[a.track.id]) : 0;
        const bTime = recentlyPlayedAt[b.track.id] ? Date.parse(recentlyPlayedAt[b.track.id]) : 0;
        return bTime - aTime || a.index - b.index;
      })
      .map(({ track }) => track);
  }, [hydrated, recentlyPlayed, recentlyPlayedAt]);

  const likedTracks = hydrated ? likedTrackIds.map(getTrack).filter((track): track is NonNullable<typeof track> => !!track) : [];
  const recentlyAdded = useMemo(
    () => [...tracks]
      .filter((track) => track.source.verified)
      .sort((a, b) => (b.dateAddedTimestamp ?? 0) - (a.dateAddedTimestamp ?? 0))
      .slice(0, 10),
    []
  );

  function playTrack(trackId: string) {
    playContext(trackId, [trackId], { type: "none", id: "" });
  }

  function playPlaylist(playlistId: string) {
    const playlist = playlistId === "liked" ? { trackIds: likedTracks.map((track) => track.id) } : userPlaylists.find((item) => item.id === playlistId);
    if (!playlist || playlist.trackIds.length === 0) return;
    playContext(playlist.trackIds[0], playlist.trackIds, { type: playlistId === "liked" ? "liked" : "playlist", id: playlistId });
  }

  return (
    <div className="flex flex-col gap-9 pt-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Your listening space</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{timeGreeting ?? "Welcome back"}</h1>
        <p className="mt-2 max-w-xl text-sm text-[var(--text-secondary)]">A small, local catalog that gets more useful as you listen, save, and make it yours.</p>
      </div>

      <section className="flex flex-col gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">Your shortcuts</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">Quick Access</h2>
        </div>
        <div className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
          <MediaCard href="/collection/tracks" title="Liked Songs" subtitle={`${likedTracks.length} songs`} coverSeed="liked" onPlay={() => playPlaylist("liked")} />
          {recentTracks.slice(0, 3).map((track) => {
            const album = getAlbum(track.albumId);
            return <MediaCard key={`quick-${track.id}`} href={album ? `/album/${album.id}` : "/collection/songs"} title={track.title} subtitle="Recently played" coverSeed={album?.coverSeed ?? track.id} trackId={track.id} onPlay={() => playTrack(track.id)} />;
          })}
          {hydrated && userPlaylists.slice(0, 3).map((playlist) => (
            <MediaCard key={`quick-${playlist.id}`} href={`/playlist/${playlist.id}`} title={playlist.title} subtitle="Your playlist" coverSeed={playlist.trackIds.length ? getAlbum(getTrack(playlist.trackIds[0])?.albumId ?? "")?.coverSeed ?? playlist.coverSeed : playlist.coverSeed} onPlay={() => playPlaylist(playlist.id)} />
          ))}
        </div>
      </section>

      <HorizontalShelf title="Jump Back In">
        {recentTracks.length === 0 ? (
          <p className="px-1 text-sm text-[var(--text-secondary)]">Play a song and it will be waiting here.</p>
        ) : recentTracks.slice(0, 8).map((track) => {
          const album = getAlbum(track.albumId);
          return <MediaCard key={track.id} href={album ? `/album/${album.id}` : "/collection/songs"} title={track.title} subtitle={`${getArtist(track.artistId)?.name ?? ""} · Recently played`} coverSeed={album?.coverSeed ?? track.id} trackId={track.id} onPlay={() => playTrack(track.id)} />;
        })}
      </HorizontalShelf>

      <HorizontalShelf title="Recently Added">
        {recentlyAdded.map((track) => {
          const album = getAlbum(track.albumId);
          return <MediaCard key={track.id} href={album ? `/album/${album.id}` : "/collection/songs"} title={track.title} subtitle={getArtist(track.artistId)?.name ?? ""} coverSeed={album?.coverSeed ?? track.id} trackId={track.id} onPlay={() => playTrack(track.id)} />;
        })}
      </HorizontalShelf>

      <HorizontalShelf title="Auralis Originals">
        {demoPlaylists.map((playlist) => (
          <MediaCard key={playlist.id} href={`/playlist/${playlist.id}`} title={playlist.title} subtitle={playlist.description} coverSeed={playlist.coverSeed} onPlay={() => playContext(playlist.trackIds[0], playlist.trackIds, { type: "playlist", id: playlist.id })} />
        ))}
      </HorizontalShelf>
    </div>
  );
}
