"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { MediaCard } from "@/components/MediaCard";
import { TrackRow } from "@/components/TrackRow";
import { demoPlaylists, searchAll } from "@/lib/demo-data";
import { usePlayerStore } from "@/stores/player-store";
import { useLibraryStore } from "@/stores/library-store";
import { useLibraryHydrated } from "@/lib/use-library-hydrated";

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const hydrated = useLibraryHydrated();
  const playContext = usePlayerStore((s) => s.playContext);
  const searchHistoryRaw = useLibraryStore((s) => s.searchHistory);
  const searchHistory = hydrated ? searchHistoryRaw : [];
  const addSearchHistory = useLibraryStore((s) => s.addSearchHistory);
  const clearSearchHistory = useLibraryStore((s) => s.clearSearchHistory);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(query), 250);
    return () => clearTimeout(id);
  }, [query]);

  function completeSearch(value: string) {
    const trimmed = value.trim();
    if (trimmed.length > 1) addSearchHistory(trimmed);
    setDebounced(trimmed);
  }

  const results = debounced.trim() ? searchAll(debounced) : null;
  const hasResults = Boolean(
    results &&
      (results.tracks.length > 0 || results.albums.length > 0 || results.artists.length > 0 || results.playlists.length > 0)
  );

  return (
    <div className="flex flex-col gap-6 pt-4">
      <form className="relative max-w-xl" onSubmit={(e) => { e.preventDefault(); completeSearch(query); }}>
        <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setQuery("");
          }}
          placeholder="What do you want to listen to?"
          aria-label="Search tracks, artists, albums, and playlists"
          enterKeyHint="search"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          className="w-full rounded-full bg-[var(--surface-elevated)] py-3 pr-10 pl-10 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none sm:text-sm"
        />
        {query && (
          <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            <X size={18} />
          </button>
        )}
      </form>

      {!results && (
        <>
          {searchHistory.length > 0 && (
            <section className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Recent searches</h2>
                <button type="button" onClick={clearSearchHistory} className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                  Clear
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {searchHistory.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      setQuery(q);
                      completeSearch(q);
                    }}
                    className="rounded-full bg-[var(--surface-elevated)] px-3 py-1.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </section>
          )}
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">Explore the local catalog</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {demoPlaylists.map((playlist) => (
                <button
                  key={playlist.id}
                  type="button"
                  onClick={() => {
                    setQuery(playlist.title);
                    completeSearch(playlist.title);
                  }}
                  className="aspect-[2/1] rounded-[var(--radius-md)] bg-[var(--surface-elevated)] p-4 text-left text-lg font-semibold hover:bg-[var(--surface)]"
                >
                  {playlist.title}
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      {results && !hasResults && (
        <p className="pt-8 text-center text-[var(--text-secondary)]">No results found for &ldquo;{debounced}&rdquo;.</p>
      )}

      {results && hasResults && (
        <div className="flex flex-col gap-8">
          {results.tracks.length > 0 && (
            <section>
              <h2 className="mb-2 text-lg font-semibold">Songs</h2>
              <div className="flex flex-col">
                {results.tracks.slice(0, 6).map((t, i) => (
                  <TrackRow
                    key={t.id}
                    track={t}
                    index={i}
                    showAlbum
                    onPlay={() =>
                      playContext(
                        t.id,
                        results.tracks.map((x) => x.id),
                        { type: "search", id: debounced }
                      )
                    }
                  />
                ))}
              </div>
            </section>
          )}
          {results.artists.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-semibold">Artists</h2>
              <div className="no-scrollbar flex gap-1 overflow-x-auto">
                {results.artists.map((a) => (
                  <MediaCard key={a.id} href={`/artist/${a.id}`} title={a.name} subtitle={a.genre} coverSeed={a.coverSeed} round />
                ))}
              </div>
            </section>
          )}
          {results.albums.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-semibold">Albums</h2>
              <div className="no-scrollbar flex gap-1 overflow-x-auto">
                {results.albums.map((a) => (
                  <MediaCard key={a.id} href={`/album/${a.id}`} title={a.title} subtitle={String(a.year)} coverSeed={a.coverSeed} />
                ))}
              </div>
            </section>
          )}
          {results.playlists.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-semibold">Playlists</h2>
              <div className="no-scrollbar flex gap-1 overflow-x-auto">
                {results.playlists.map((p) => (
                  <MediaCard key={p.id} href={`/playlist/${p.id}`} title={p.title} subtitle={p.description} coverSeed={p.coverSeed} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
