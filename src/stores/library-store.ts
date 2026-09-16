import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Playlist } from "@/lib/types";
import { P4B_VERIFIED_TRACK_IDS, REFERENCE_LIKED_TRACK_IDS } from "@/lib/real-tracks";

type LibraryState = {
  catalogSeedVersion: number;
  likedSeedVersion: number;
  catalogTrackIds: string[];
  likedTrackIds: string[];
  savedAlbumIds: string[];
  followedArtistIds: string[];
  userPlaylists: Playlist[];
  recentlyPlayed: string[];
  recentlyPlayedAt: Record<string, string>;
  searchHistory: string[];

  toggleLike: (trackId: string) => void;
  isLiked: (trackId: string) => boolean;
  toggleSaveAlbum: (albumId: string) => void;
  isAlbumSaved: (albumId: string) => boolean;
  toggleFollowArtist: (artistId: string) => void;
  isArtistFollowed: (artistId: string) => boolean;

  createPlaylist: (title: string) => string;
  renamePlaylist: (id: string, title: string) => void;
  deletePlaylist: (id: string) => void;
  addTrackToPlaylist: (playlistId: string, trackId: string) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  reorderPlaylistTrack: (playlistId: string, from: number, to: number) => void;

  pushRecentlyPlayed: (trackId: string) => void;
  addSearchHistory: (query: string) => void;
  clearSearchHistory: () => void;
};

const CATALOG_SEED_VERSION = 1;
const LIKED_SEED_VERSION = 2;

// Versioned seed migrations are append-only. To introduce more default
// catalog membership or default-liked tracks, bump the matching version and
// add the new ids under that version. Migrations only walk versions newer
// than the user's stored version, then deduplicate, so a track removed from
// the user's library is never re-added by a later render or reload.
const CATALOG_SEED_IDS_BY_VERSION: Record<number, string[]> = { 1: [] };
const LIKED_SEED_IDS_BY_VERSION: Record<number, string[]> = {
  1: REFERENCE_LIKED_TRACK_IDS,
  2: P4B_VERIFIED_TRACK_IDS,
};
let persistMigratedState: ((state: Partial<LibraryState>) => void) | null = null;

function applySeedMigrations(
  existingIds: string[],
  storedVersion: number,
  currentVersion: number,
  idsByVersion: Record<number, string[]>
) {
  const ids = [...new Set(existingIds)];
  for (let version = Math.max(0, storedVersion) + 1; version <= currentVersion; version++) {
    for (const id of idsByVersion[version] ?? []) {
      if (!ids.includes(id)) ids.push(id);
    }
  }
  return ids;
}

export const useLibraryStore = create<LibraryState>()(
  persist(
    (set, get) => {
      // Keep the wrapped setter available to the post-hydration callback;
      // Zustand can invoke that callback synchronously during store creation,
      // before the exported hook variable itself has been assigned.
      persistMigratedState = (state) => set(state);
      return ({
      catalogSeedVersion: CATALOG_SEED_VERSION,
      likedSeedVersion: LIKED_SEED_VERSION,
      catalogTrackIds: [],
      likedTrackIds: [],
      savedAlbumIds: [],
      followedArtistIds: [],
      userPlaylists: [],
      recentlyPlayed: [],
      recentlyPlayedAt: {},
      searchHistory: [],

      toggleLike: (trackId) =>
        set((s) => ({
          likedTrackIds: s.likedTrackIds.includes(trackId)
            ? s.likedTrackIds.filter((id) => id !== trackId)
            : [trackId, ...s.likedTrackIds],
        })),
      isLiked: (trackId) => get().likedTrackIds.includes(trackId),

      toggleSaveAlbum: (albumId) =>
        set((s) => ({
          savedAlbumIds: s.savedAlbumIds.includes(albumId)
            ? s.savedAlbumIds.filter((id) => id !== albumId)
            : [albumId, ...s.savedAlbumIds],
        })),
      isAlbumSaved: (albumId) => get().savedAlbumIds.includes(albumId),

      toggleFollowArtist: (artistId) =>
        set((s) => ({
          followedArtistIds: s.followedArtistIds.includes(artistId)
            ? s.followedArtistIds.filter((id) => id !== artistId)
            : [artistId, ...s.followedArtistIds],
        })),
      isArtistFollowed: (artistId) => get().followedArtistIds.includes(artistId),

      createPlaylist: (title) => {
        // Date.now() alone collides if two playlists are ever created within
        // the same millisecond (e.g. a very fast double-click); the random
        // suffix guarantees a unique id regardless of timing.
        const id = `up-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        set((s) => ({
          userPlaylists: [
            { id, title, description: "", coverSeed: id, trackIds: [], editable: true, ownerId: "you" },
            ...s.userPlaylists,
          ],
        }));
        return id;
      },
      renamePlaylist: (id, title) =>
        set((s) => ({
          userPlaylists: s.userPlaylists.map((p) => (p.id === id ? { ...p, title } : p)),
        })),
      deletePlaylist: (id) =>
        set((s) => ({ userPlaylists: s.userPlaylists.filter((p) => p.id !== id) })),
      addTrackToPlaylist: (playlistId, trackId) =>
        set((s) => ({
          userPlaylists: s.userPlaylists.map((p) =>
            p.id === playlistId && !p.trackIds.includes(trackId)
              ? { ...p, trackIds: [...p.trackIds, trackId] }
              : p
          ),
        })),
      removeTrackFromPlaylist: (playlistId, trackId) =>
        set((s) => ({
          userPlaylists: s.userPlaylists.map((p) =>
            p.id === playlistId ? { ...p, trackIds: p.trackIds.filter((id) => id !== trackId) } : p
          ),
        })),
      reorderPlaylistTrack: (playlistId, from, to) =>
        set((s) => ({
          userPlaylists: s.userPlaylists.map((p) => {
            if (p.id !== playlistId) return p;
            const ids = [...p.trackIds];
            const [moved] = ids.splice(from, 1);
            ids.splice(to, 0, moved);
            return { ...p, trackIds: ids };
          }),
        })),

      pushRecentlyPlayed: (trackId) =>
        set((s) => {
          const recentlyPlayed = [trackId, ...s.recentlyPlayed.filter((id) => id !== trackId)].slice(0, 30);
          const recentlyPlayedAt = Object.fromEntries(
            recentlyPlayed.map((id) => [id, id === trackId ? new Date().toISOString() : s.recentlyPlayedAt[id]]).filter(([, at]) => typeof at === "string")
          );
          return { recentlyPlayed, recentlyPlayedAt };
        }),
      addSearchHistory: (query) =>
        set((s) => ({
          searchHistory: [query, ...s.searchHistory.filter((q) => q !== query)].slice(0, 10),
        })),
      clearSearchHistory: () => set({ searchHistory: [] }),
      });
    },
    {
      name: "auralis-library",
      // localStorage can hold anything — a stale schema, hand-edited JSON,
      // or garbage from a browser extension. Without this, a single bad
      // field (e.g. `likedTrackIds: null`) throws on the first `.includes`
      // call and permanently crashes the app on every reload.
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<LibraryState>;
        const asStringArray = (value: unknown): string[] =>
          Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === "string"))] : [];
        const asString = (value: unknown, fallback: string): string => (typeof value === "string" ? value : fallback);
        const asVersion = (value: unknown, fallback: number): number =>
          typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : fallback;
        const asStringRecord = (value: unknown): Record<string, string> => {
          if (!value || typeof value !== "object" || Array.isArray(value)) return {};
          return Object.fromEntries(Object.entries(value).filter(([, item]) => typeof item === "string"));
        };
        // A playlist needs a real id and trackIds to be usable at all — those
        // entries are dropped. Every other field (title, description,
        // coverSeed, ...) is normalized to a safe default instead of being
        // required, so a partially-written or stale record doesn't lose the
        // user's actual tracks, and doesn't crash downstream consumers like
        // cover.ts's hash(), which dereferences coverSeed.length.
        const toPlaylist = (value: unknown): Playlist | null => {
          if (!value || typeof value !== "object") return null;
          const raw = value as Partial<Playlist>;
          if (typeof raw.id !== "string" || !Array.isArray(raw.trackIds)) return null;
          return {
            id: raw.id,
            title: asString(raw.title, "Untitled playlist"),
            description: asString(raw.description, ""),
            coverSeed: asString(raw.coverSeed, raw.id),
            trackIds: raw.trackIds.filter((item): item is string => typeof item === "string"),
            editable: raw.editable !== false,
            ownerId: asString(raw.ownerId, "you"),
          };
        };

        const legacyLikedSeeded = (persisted as { hasSeededReferenceLikes?: unknown }).hasSeededReferenceLikes === true;
        const storedCatalogVersion = asVersion(persisted.catalogSeedVersion, 0);
        // The legacy boolean only recorded the original seed (version 1), so
        // legacy users still need to receive later append-only seed versions.
        const storedLikedVersion = asVersion(persisted.likedSeedVersion, legacyLikedSeeded ? 1 : 0);
        const catalogTrackIds = applySeedMigrations(asStringArray(persisted.catalogTrackIds), storedCatalogVersion, CATALOG_SEED_VERSION, CATALOG_SEED_IDS_BY_VERSION);
        const likedTrackIds = applySeedMigrations(asStringArray(persisted.likedTrackIds), storedLikedVersion, LIKED_SEED_VERSION, LIKED_SEED_IDS_BY_VERSION);
        const recentlyPlayed = asStringArray(persisted.recentlyPlayed);
        const recentlyPlayedAt = asStringRecord(persisted.recentlyPlayedAt);

        return {
          ...currentState,
          catalogSeedVersion: CATALOG_SEED_VERSION,
          likedSeedVersion: LIKED_SEED_VERSION,
          catalogTrackIds,
          likedTrackIds,
          savedAlbumIds: asStringArray(persisted.savedAlbumIds),
          followedArtistIds: asStringArray(persisted.followedArtistIds),
          recentlyPlayed,
          recentlyPlayedAt,
          searchHistory: asStringArray(persisted.searchHistory),
          userPlaylists: Array.isArray(persisted.userPlaylists)
            ? persisted.userPlaylists.map(toPlaylist).filter((p): p is Playlist => p !== null)
            : [],
        };
      },
      // `merge` supplies the migrated state to Zustand but does not rewrite
      // the old JSON by itself. A no-op state write commits the coerced,
      // version-bumped snapshot so an unlike after migration stays unliked.
      onRehydrateStorage: () => (state) => {
        if (state) persistMigratedState?.({ catalogSeedVersion: state.catalogSeedVersion, likedSeedVersion: state.likedSeedVersion });
      },
    }
  )
);
