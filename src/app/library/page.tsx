"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Heart, Plus, Search } from "lucide-react";
import { albums, artists, getAlbum, getTrack, normalizeSearchText } from "@/lib/demo-data";
import { coverDataUri } from "@/lib/cover";
import { useLibraryStore } from "@/stores/library-store";
import { useLibraryHydrated } from "@/lib/use-library-hydrated";

type Filter = "all" | "playlists" | "artists" | "albums";

const EMPTY: never[] = [];

export default function LibraryPage() {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const hydrated = useLibraryHydrated();
  const userPlaylistsRaw = useLibraryStore((s) => s.userPlaylists);
  const followedArtistIdsRaw = useLibraryStore((s) => s.followedArtistIds);
  const savedAlbumIdsRaw = useLibraryStore((s) => s.savedAlbumIds);
  const userPlaylists = hydrated ? userPlaylistsRaw : EMPTY;
  const followedArtistIds = hydrated ? followedArtistIdsRaw : EMPTY;
  const savedAlbumIds = hydrated ? savedAlbumIdsRaw : EMPTY;
  const createPlaylist = useLibraryStore((s) => s.createPlaylist);

  function createAndOpenPlaylist() {
    const id = createPlaylist(`My Playlist #${userPlaylists.length + 1}`);
    router.push(`/playlist/${id}`);
  }

  const items = useMemo(() => {
    const list: { id: string; type: "playlist" | "artist" | "album" | "liked"; title: string; subtitle: string; coverSeed: string; href: string; round?: boolean }[] = [];
    if (filter === "all" || filter === "playlists") {
      list.push({ id: "liked", type: "liked", title: "Liked Songs", subtitle: "Playlist", coverSeed: "liked", href: "/collection/tracks" });
      list.push({ id: "all-songs", type: "playlist", title: "All Songs", subtitle: "Full catalog", coverSeed: "all-songs", href: "/collection/songs" });
      for (const p of userPlaylists) {
        const firstTrack = getTrack(p.trackIds[0]);
        const firstAlbum = firstTrack ? getAlbum(firstTrack.albumId) : undefined;
        list.push({ id: p.id, type: "playlist", title: p.title, subtitle: "Your playlist", coverSeed: firstAlbum?.coverSeed ?? p.coverSeed, href: `/playlist/${p.id}` });
      }
    }
    if (filter === "all" || filter === "artists") {
      for (const a of artists.filter((a) => followedArtistIds.includes(a.id))) {
        list.push({ id: a.id, type: "artist", title: a.name, subtitle: "Artist", coverSeed: a.coverSeed, href: `/artist/${a.id}`, round: true });
      }
    }
    if (filter === "all" || filter === "albums") {
      for (const a of albums.filter((a) => savedAlbumIds.includes(a.id))) {
        list.push({ id: a.id, type: "album", title: a.title, subtitle: "Album", coverSeed: a.coverSeed, href: `/album/${a.id}` });
      }
    }
    const q = normalizeSearchText(query);
    return q ? list.filter((i) => normalizeSearchText(i.title).includes(q)) : list;
  }, [filter, query, userPlaylists, followedArtistIds, savedAlbumIds]);

  return (
    <div className="flex flex-col gap-5 pt-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Your Library</h1>
        <button
          type="button"
          onClick={createAndOpenPlaylist}
          className="flex items-center gap-1.5 rounded-full bg-[var(--surface-elevated)] px-3 py-1.5 text-sm font-medium hover:bg-[var(--border)]"
        >
          <Plus size={16} /> New Playlist
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(["all", "playlists", "artists", "albums"] as Filter[]).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium capitalize ${
              filter === f ? "bg-[var(--accent)] text-[var(--accent-contrast)]" : "bg-[var(--surface-elevated)] text-[var(--text-secondary)]"
            }`}
          >
            {f === "all" ? "All" : f === "playlists" ? "Playlists" : f === "artists" ? "Followed artists" : "Saved albums"}
          </button>
        ))}
        <div className="relative ml-auto">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your library"
            aria-label="Search your library"
            enterKeyHint="search"
            className="rounded-full bg-[var(--surface-elevated)] py-1.5 pr-3 pl-8 text-base placeholder:text-[var(--text-muted)] focus:outline-none sm:text-sm"
          />
        </div>
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {items.map((item) => (
          <li key={`${item.type}-${item.id}`}>
            <Link href={item.href} className="flex flex-col gap-2 rounded-[var(--radius-md)] p-2 hover:bg-[var(--surface-elevated)]">
              <div className={`relative aspect-square overflow-hidden bg-[var(--surface)] ${item.round ? "rounded-full" : "rounded-[var(--radius-sm)]"}`}>
                {item.type === "liked" ? (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[var(--accent)] to-[#1a5c3a]">
                    <Heart size={32} fill="white" color="white" />
                  </div>
                ) : (
                  <Image src={coverDataUri(item.coverSeed)} alt="" fill sizes="160px" className="object-cover" unoptimized />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{item.title}</p>
                <p className="truncate text-xs text-[var(--text-secondary)]">{item.subtitle}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      {filter === "all" && (
        <details className="rounded-[var(--radius-md)] border border-[var(--border)] p-4">
          <summary className="cursor-pointer text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            Auralis Originals · browse the built-in demo playlists
          </summary>
          <p className="mt-3 text-sm text-[var(--text-muted)]">These playlists are part of the demo catalog, not your library.</p>
        </details>
      )}
    </div>
  );
}
