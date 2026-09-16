"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import { Pencil, Play, Plus, Shuffle, Trash2, X } from "lucide-react";
import { EntityHeader } from "@/components/EntityHeader";
import { TrackRow } from "@/components/TrackRow";
import { getAlbum, getArtist, getPlaylist, getTrack, normalizeSearchText, tracks as allTracks } from "@/lib/demo-data";
import { usePlayerStore } from "@/stores/player-store";
import { useLibraryStore } from "@/stores/library-store";
import { useLibraryHydrated } from "@/lib/use-library-hydrated";
import { useDismiss } from "@/lib/use-dismiss";

export function PlaylistView({ playlistId }: { playlistId: string }) {
  const router = useRouter();
  const hydrated = useLibraryHydrated();
  const userPlaylistsRaw = useLibraryStore((s) => s.userPlaylists);
  const userPlaylists = hydrated ? userPlaylistsRaw : [];
  const renamePlaylist = useLibraryStore((s) => s.renamePlaylist);
  const deletePlaylist = useLibraryStore((s) => s.deletePlaylist);
  const addTrackToPlaylist = useLibraryStore((s) => s.addTrackToPlaylist);
  const removeTrackFromPlaylist = useLibraryStore((s) => s.removeTrackFromPlaylist);
  const reorderPlaylistTrack = useLibraryStore((s) => s.reorderPlaylistTrack);
  const playContext = usePlayerStore((s) => s.playContext);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const shuffleOn = usePlayerStore((s) => s.shuffle);

  const [renaming, setRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const deleteDialogRef = useRef<HTMLDivElement>(null);
  const closeDeleteDialog = useCallback(() => setConfirmDelete(false), []);
  useDismiss(deleteDialogRef, confirmDelete, closeDeleteDialog);
  const pickerDialogRef = useRef<HTMLDivElement>(null);
  const closePicker = useCallback(() => setPickerOpen(false), []);
  useDismiss(pickerDialogRef, pickerOpen, closePicker);

  const playlist = userPlaylists.find((p) => p.id === playlistId) ?? getPlaylist(playlistId);
  const editable = !!playlist?.editable;

  const filteredCatalog = useMemo(() => {
    const q = normalizeSearchText(pickerQuery);
    return allTracks.filter((t) => !q || normalizeSearchText(t.title).includes(q) || normalizeSearchText(getArtist(t.artistId)?.name ?? "").includes(q)).slice(0, 30);
  }, [pickerQuery]);

  if (!playlist) {
    // A user-created playlist only exists in localStorage, so before hydration
    // finishes this is indistinguishable from "not found" — show a neutral
    // loading state rather than briefly claiming the playlist doesn't exist.
    if (!hydrated) {
      return <p className="pt-8 text-[var(--text-secondary)]">Loading playlist…</p>;
    }
    return <p className="pt-8 text-[var(--text-secondary)]">This playlist isn&rsquo;t available.</p>;
  }

  const trackList = playlist.trackIds.map(getTrack).filter((t): t is NonNullable<typeof t> => !!t);
  const totalMin = Math.round(trackList.reduce((sum, t) => sum + t.duration, 0) / 60);
  const firstAlbum = trackList[0] ? getAlbum(trackList[0].albumId) : undefined;

  return (
    <div className="flex flex-col gap-6 pt-4">
      <EntityHeader
        type="Playlist"
        title={playlist.title}
        subtitle={`${playlist.description ? playlist.description + " · " : ""}${trackList.length} songs, ${totalMin} min`}
        coverSeed={firstAlbum?.coverSeed ?? playlist.coverSeed}
      >
        {editable &&
          (renaming ? (
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (draftTitle.trim()) renamePlaylist(playlist.id, draftTitle.trim());
                setRenaming(false);
              }}
            >
              <input
                autoFocus
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                className="rounded-[var(--radius-sm)] bg-[var(--surface-elevated)] px-2 py-1 text-sm"
                aria-label="Playlist name"
              />
              <button type="submit" className="text-sm text-[var(--accent)]">
                Save
              </button>
            </form>
          ) : (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setDraftTitle(playlist.title);
                  setRenaming(true);
                }}
                className="flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <Pencil size={12} /> Rename
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--danger)]"
              >
                <Trash2 size={12} /> Delete
              </button>
            </div>
          ))}
      </EntityHeader>

      <div className="flex items-center gap-4">
        <button
          type="button"
          aria-label={`Play ${playlist.title}`}
          disabled={trackList.length === 0}
          onClick={() => playContext(trackList[0].id, playlist.trackIds, { type: "playlist", id: playlist.id })}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-40"
        >
          <Play size={24} fill="currentColor" className="ml-1" />
        </button>
        <button
          type="button"
          aria-label="Shuffle play"
          aria-pressed={shuffleOn}
          disabled={trackList.length === 0}
          onClick={() => {
            if (!shuffleOn) toggleShuffle();
            playContext(trackList[0].id, playlist.trackIds, { type: "playlist", id: playlist.id });
          }}
          className="text-[var(--text-secondary)] hover:text-[var(--accent)] disabled:opacity-40"
        >
          <Shuffle size={22} />
        </button>
        {editable && (
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1.5 text-sm hover:border-[var(--text-secondary)]"
          >
            <Plus size={14} /> Add songs
          </button>
        )}
      </div>

      <div className="flex flex-col">
        {trackList.length === 0 && <p className="text-[var(--text-secondary)]">This playlist is empty.</p>}
        {trackList.map((t, i) => (
          <TrackRow
            key={`${t.id}-${i}`}
            track={t}
            index={i}
            showAlbum
            draggable={editable}
            onDragStart={() => setDragIndex(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (dragIndex !== null && dragIndex !== i) reorderPlaylistTrack(playlist.id, dragIndex, i);
              setDragIndex(null);
            }}
            onDragEnd={() => setDragIndex(null)}
            onPlay={() => playContext(t.id, playlist.trackIds, { type: "playlist", id: playlist.id })}
            onRemove={editable ? () => removeTrackFromPlaylist(playlist.id, t.id) : undefined}
          />
        ))}
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Confirm delete playlist">
          <div ref={deleteDialogRef} className="w-full max-w-sm rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-elevated)] p-5">
            <h2 className="text-lg font-semibold">Delete &ldquo;{playlist.title}&rdquo;?</h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">This can&rsquo;t be undone.</p>
            <div className="mt-4 flex justify-end gap-3">
              <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-full px-4 py-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deletePlaylist(playlist.id);
                  router.push("/library");
                }}
                className="rounded-full bg-[var(--danger)] px-4 py-2 text-sm font-medium text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Add songs to playlist">
          <div ref={pickerDialogRef} className="flex max-h-[70vh] w-full max-w-md flex-col rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Add songs</h2>
              <button type="button" aria-label="Close" onClick={() => setPickerOpen(false)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                <X size={18} />
              </button>
            </div>
            <input
              autoFocus
              value={pickerQuery}
              onChange={(e) => setPickerQuery(e.target.value)}
              placeholder="Search songs"
              aria-label="Search songs to add"
              className="mb-3 rounded-full bg-[var(--surface)] px-4 py-2 text-sm focus:outline-none"
            />
            <ul className="flex-1 overflow-y-auto">
              {filteredCatalog.map((t) => {
                const added = playlist.trackIds.includes(t.id);
                return (
                  <li key={t.id} className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2 py-2 hover:bg-[var(--surface)]">
                    <span className="truncate text-sm">{t.title}</span>
                    <button
                      type="button"
                      disabled={added}
                      onClick={() => addTrackToPlaylist(playlist.id, t.id)}
                      className="shrink-0 text-xs font-medium text-[var(--accent)] disabled:text-[var(--text-muted)]"
                    >
                      {added ? "Added" : "Add"}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
