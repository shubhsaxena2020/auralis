# Auralis Phase 4 reconstruction

## Scope

This pass incrementally reconstructed the existing catalog and library UX. No
new songs, artists, albums, audio files, or playback providers were added.

## Changes

- Replaced the persisted reference-like boolean with `catalogSeedVersion` and
  `likedSeedVersion`, both starting at version 1. The migration pattern is
  append-only and version-gated, deduplicates ids, preserves prior unlikes, and
  rewrites coerced state after hydration. A `recentlyPlayedAt` ISO timestamp
  map is persisted alongside the existing recent id list.
- Removed `Reference Liked Songs` from the advertised playlist catalog and
  sidebar. Its direct URL redirects to `/collection/tracks`, documented in the
  route source.
- Added `/collection/songs`, a full merged-catalog TrackRow table with title,
  artist, album, date-added, and duration sorting. Added All Songs to the
  sidebar and Library.
- Rebuilt Home around Quick Access, Jump Back In, Recently Added, and the
  secondary Auralis Originals shelf. Recent shelves are driven by store data;
  catalog sorting uses `dateAddedTimestamp` derived from the existing display
  dates/catalog years.
- Rebuilt library navigation around Liked Songs, All Songs, user playlists,
  and followed/saved filters. Auralis Originals is a collapsed secondary
  group.
- Wired playlist creation to `My Playlist #N` plus immediate navigation,
  confirmation-gated deletion, native drag-and-drop reorder, in-playlist
  catalog search/add, first-track album-art covers, and TrackRow Add to
  Playlist picker with duplicate-disabled states.
- Kept Like/Unlike on TrackRow and Now Playing unified through the existing
  store methods, and added like controls to Home track cards.
- Normalized local search with Unicode NFKD/combining-mark removal and locale
  lowercasing. Search history is now written only on submit or explicit
  selection.
- Enabled YouTube volume/mute controls through the official IFrame Player API
  (`setVolume`, `mute`, and `unMute`) and set `youtube.canSetVolume` to true.
- Added the single-player regression test for desktop/mobile Now Playing and
  updated intentional UI-shape assertions in the existing suite.

## Verification

All commands were run from `C:\Users\shubh\Projects\auralis`.

### Typecheck

Command: `npx tsc --noEmit`

Observed terminal output: no output; exit code `0`.

### Lint

Command: `npm run lint`

```text
> auralis@0.1.0 lint
> eslint
```

Exit code: `0`.

### Production build

Command: `npm run build`

```text
> auralis@0.1.0 build
> next build

▲ Next.js 16.3.5 (Turbopack)
✓ Running next.config.ts took 24ms

  Creating an optimized production build ...
✓ Compiled successfully in 674ms
  Running TypeScript ...
  Finished TypeScript in 1318ms ...
  Collecting page data using 13 workers ...
  Generating static pages using 13 workers (0/9)
✓ Generating static pages using 13 workers (9/9) in 717ms
  Finalizing page optimization ...

Route (app)
┌ ○ /
├ ○ /_not-found
├ ƒ /album/[id]
├ ƒ /artist/[id]
├ ○ /collection/songs
├ ○ /collection/tracks
├ ○ /library
├ ƒ /playlist/[id]
├ ○ /search
└ ○ /settings
```

Exit code: `0`.

### Playwright

Command: `npx playwright test`

```text
Running 94 tests using 7 workers

  10 skipped
  84 passed (21.2s)
```

Exit code: `0`. The passing run covered both desktop and mobile projects,
including the new catalog reconstruction, versioned-seed, native playlist
reorder, YouTube volume visibility, and single-YouTube-iframe regression
tests.

The YouTube volume implementation follows the documented API reference:
https://developers.google.com/youtube/iframe_api_reference
