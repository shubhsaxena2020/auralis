import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Playlist } from "@/lib/types";
import { REFERENCE_LIKED_TRACK_IDS } from "@/lib/real-tracks";

type LibraryState = {
  hasSeededReferenceLikes: boolean;
  likedTrackIds: string[];
  savedAlbumIds: string[];
  followedArtistIds: string[];
  userPlaylists: Playlist[];
  recentlyPlayed: string[];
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

export const useLibraryStore = create<LibraryState>()(
  persist(
    (set, get) => ({
      hasSeededReferenceLikes: false,
      likedTrackIds: [],
      savedAlbumIds: [],
      followedArtistIds: [],
      userPlaylists: [],
      recentlyPlayed: [],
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
        const id = `up-${Date.now()}`;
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
        set((s) => ({
          recentlyPlayed: [trackId, ...s.recentlyPlayed.filter((id) => id !== trackId)].slice(0, 30),
        })),
      addSearchHistory: (query) =>
        set((s) => ({
          searchHistory: [query, ...s.searchHistory.filter((q) => q !== query)].slice(0, 10),
        })),
      clearSearchHistory: () => set({ searchHistory: [] }),
    }),
    {
      name: "auralis-library",
      // localStorage can hold anything — a stale schema, hand-edited JSON,
      // or garbage from a browser extension. Without this, a single bad
      // field (e.g. `likedTrackIds: null`) throws on the first `.includes`
      // call and permanently crashes the app on every reload.
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<LibraryState>;
        const asStringArray = (value: unknown): string[] =>
          Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
        const asString = (value: unknown, fallback: string): string => (typeof value === "string" ? value : fallback);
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

        // One-time seed: pre-populate the Reference Liked Songs showcase
        // tracks into Liked Songs on a visitor's very first load only. The
        // flag (itself persisted) guarantees this never re-adds a track the
        // user has since unliked.
        const alreadySeeded = (persisted as { hasSeededReferenceLikes?: unknown }).hasSeededReferenceLikes === true;
        const likedTrackIds = asStringArray(persisted.likedTrackIds);
        const seededLikedTrackIds = alreadySeeded
          ? likedTrackIds
          : [...REFERENCE_LIKED_TRACK_IDS, ...likedTrackIds.filter((id) => !REFERENCE_LIKED_TRACK_IDS.includes(id))];

        return {
          ...currentState,
          hasSeededReferenceLikes: true,
          likedTrackIds: seededLikedTrackIds,
          savedAlbumIds: asStringArray(persisted.savedAlbumIds),
          followedArtistIds: asStringArray(persisted.followedArtistIds),
          recentlyPlayed: asStringArray(persisted.recentlyPlayed),
          searchHistory: asStringArray(persisted.searchHistory),
          userPlaylists: Array.isArray(persisted.userPlaylists)
            ? persisted.userPlaylists.map(toPlaylist).filter((p): p is Playlist => p !== null)
            : [],
        };
      },
    }
  )
);
