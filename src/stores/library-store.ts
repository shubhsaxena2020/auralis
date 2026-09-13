import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Playlist } from "@/lib/types";

type LibraryState = {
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
    { name: "auralis-library" }
  )
);
