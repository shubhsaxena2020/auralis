# Auralis architecture and maintainability audit

Scope: read-only review of the Next.js 16 App Router source, with emphasis on the requested player, library, provider, data-model, routing, and server/client-boundary concerns.

## BLOCKERS

None confirmed for the current fictional demo catalog. The project type-checks and lints cleanly, but the high-severity findings below should be addressed before treating the architecture as a foundation for a real Spotify-backed product.

## HIGH

### 1. CONFIRMED — shuffle breaks `next()` and end-of-track progression

`usePlayerStore.toggleShuffle` in `src/stores/player-store.ts:158-162` and `playContext` in `src/stores/player-store.ts:73-84` deliberately build `shuffledQueue` without the current track. `next` in `src/stores/player-store.ts:104-112` then searches that queue for `currentTrackId`. Once shuffle is enabled, `idx` is `-1`, so the normal next-track branch is skipped and playback stops unless context repeat is enabled. `onTrackEnded` in `src/stores/player-store.ts:143-149` reaches the same path.

Impact: shuffle is not a valid player state; it fails the primary transition it is intended to control. Repair the queue model (for example, keep the current item in the ordered queue or track a separate shuffle cursor) and add transition tests for toggle-shuffle, next, repeat, manual queue, and track-ended behavior.

### 2. CONFIRMED — persisted library state has an inconsistent hydration contract

`useLibraryHydrated` in `src/lib/use-library-hydrated.ts:6-10` is used by `HomePage` (`src/app/page.tsx:18-30`) and `LikedSongsPage` (`src/app/collection/tracks/page.tsx:11-19`), but not by `Sidebar` (`src/components/Sidebar.tsx:15-22`), `LibraryPage` (`src/app/library/page.tsx:13-41`), `SearchPage` (`src/app/search/page.tsx:11-31`), or `PlaylistView` (`src/components/PlaylistView.tsx:12-41`). Those consumers render persisted arrays and persisted playlist content directly while `persist` in `src/stores/library-store.ts:32-35` uses its default hydration behavior and no explicit hydration-status API.

Impact: persistence-sensitive UI can render empty/default state, then change after localStorage rehydrates; the behavior differs by route and component. This is a confirmed flash/stale-render risk. A hydration mismatch is a further risk if the storage strategy or timing changes, but is not claimed as confirmed here. Establish one store-level hydration contract (`skipHydration` plus an explicit rehydrate gate, or a shared hydration boundary) and apply it consistently.

### 3. CONFIRMED — the Spotify “provider boundary” does not exist yet

`src/lib/spotify.ts:1-19` exports only an environment-variable boolean and a scope list. It defines no `MusicProvider` interface, catalog operations, playback operations, auth/session abstraction, or adapter. `PlayerEngine` in `src/components/PlayerEngine.tsx:6-8,39-70` imports `getTrack`, `getArtist`, `getAlbum`, and `synthTrackUrl` directly. The route/page and view components also import `src/lib/demo-data.ts` directly, including `HomePage`, `SearchPage`, `AlbumView`, `ArtistView`, `PlaylistView`, and `TrackRow`.

Impact: adding Spotify will require changing many UI components and the engine rather than adding an implementation behind a stable contract. The settings copy at `src/app/settings/page.tsx:28-34` accurately says OAuth and Web Playback SDK are not wired; the code is therefore not currently ready for a provider swap. Define provider-facing domain operations and normalized view models first, then make demo and Spotify adapters implement them.

### 4. CONFIRMED — route content is client-bound and server route wrappers add no data boundary

`src/app/page.tsx:1`, `src/app/search/page.tsx:1`, `src/app/library/page.tsx:1`, and `src/app/collection/tracks/page.tsx:1` are client pages. The dynamic routes (`src/app/album/[id]/page.tsx:3-5`, `src/app/artist/[id]/page.tsx:3-5`, and `src/app/playlist/[id]/page.tsx:3-5`) only await `params` and pass the ID to client views. The views themselves are client modules: `AlbumView` (`src/components/AlbumView.tsx:1`), `ArtistView` (`src/components/ArtistView.tsx:1`), and `PlaylistView` (`src/components/PlaylistView.tsx:1`).

Impact: catalog lookup, joins, search, and route rendering are shipped to the browser, and there is no server-side fetch/cache/auth seam for future remote data. `RootLayout` is correctly server-side in `src/app/layout.tsx:1-37`, and its client `AppShell` receives `children`, but that good composition is underused because nearly all actual route content is client code. Keep interactive controls client-side and move data fetching/entity rendering to server pages, passing serializable view data into small client controls.

## MEDIUM

### 1. CONFIRMED — `PlayerEngine` is coupled to demo audio and has incomplete async/resource lifecycle handling

`PlayerEngine` ignores `Track.src` and always calls `synthTrackUrl` at `src/components/PlayerEngine.tsx:42-55`. The promise has no rejection handler, while `synthTrackUrl` constructs `OfflineAudioContext` at `src/lib/synth-audio.ts:56-80`; a browser capability/rendering failure can leave the store reporting `isPlaying: true` without setting `error`. There is also no `audio.onerror` handler in `PlayerEngine`.

`synth-audio.ts:49-84` retains every generated promise forever, and generated blob URLs from `URL.createObjectURL` at line 80 are never revoked. The cancellation flag in `PlayerEngine.tsx:44-68` prevents stale assignment but does not cancel rendering or reclaim URLs. This is bounded for the tiny demo catalog but becomes a memory/resource problem with a larger or remote catalog. Introduce a playback-engine interface, handle render/load failures, and define URL ownership and revocation.

### 2. CONFIRMED — mutable/duplicated catalog relationships make `demo-data` fragile as a domain model

`albums` is exported as mutable `Album[]` at `src/lib/demo-data.ts:28-38`, then each album is mutated during `tracks` construction at `src/lib/demo-data.ts:52-55`. The same relationship is represented both by `Track.albumId` and `Album.trackIds`. Consumers repeatedly reconstruct joins with `map(...).filter(...)`, for example `AlbumView` (`src/components/AlbumView.tsx:22-24`) and `PlaylistView` (`src/components/PlaylistView.tsx:41-42`), while `getTrack`, `getAlbum`, and `getArtist` perform linear scans at `src/lib/demo-data.ts:78-88`.

This is acceptable for demo data but creates hidden initialization order, duplicated sources of truth, and broad UI dependence on catalog lookup helpers. Build immutable catalog fixtures or an explicit repository/index layer, and keep relationship validation in that layer.

### 3. CONFIRMED — store actions do not enforce their own data invariants

`reorderPlaylistTrack` in `src/stores/library-store.ts:98-103` accepts unchecked `from` and `to` indices. With `noUncheckedIndexedAccess` absent from `tsconfig.json:2-19`, TypeScript treats the destructured `moved` value as a string even when `splice` returns no element; invalid input can insert `undefined` into a persisted `string[]`. `createPlaylist`, `renamePlaylist`, and `addTrackToPlaylist` also rely on UI callers to provide acceptable titles and IDs (`src/stores/library-store.ts:67-86`).

The store is a public mutation boundary inside the application, so it should validate indices, normalize titles, reject unknown IDs, and only permit edits to editable playlists. Enable stricter indexed-access checking where practical.

### 4. CONFIRMED — persistence has no schema/version/migration policy

`useLibraryStore` configures `persist` with only `{ name: "auralis-library" }` at `src/stores/library-store.ts:32-35`. There is no `version`, `migrate`, `partialize`, or corruption fallback. The current state is simple, but future changes to `Playlist`, IDs, or library fields will leave old localStorage data to be merged into new code without an explicit migration strategy. Add a versioned persisted DTO and migration boundary before the state becomes user data.

### 5. CONFIRMED — error, loading, and not-found boundaries are absent

`src/app` contains no `error.tsx`, `global-error.tsx`, `loading.tsx`, or `not-found.tsx`. Dynamic views return inline text for unknown entities (`AlbumView`, `ArtistView`, and `PlaylistView`), but the route layer does not establish a standard not-found response. There is also no route-level loading UI for future provider requests and no recovery UI for render/data failures. Add segment-appropriate boundaries as soon as remote data or OAuth flows are introduced.

### 6. CONFIRMED — several components combine unrelated presentation and state responsibilities

`PlayerBar` is 225 lines (`src/components/PlayerBar.tsx:33-225`) and contains desktop controls, mobile mini-player markup, library mutations, queue/panel controls, and formatting. `NowPlayingPanel` is 213 lines (`src/components/NowPlayingPanel.tsx:12-213`) and combines queue rendering, now-playing rendering, desktop docking, mobile-sheet state, and responsive tab behavior. `PlaylistView` is 208 lines (`src/components/PlaylistView.tsx:12-208`) and combines entity display, playlist CRUD, confirmation UI, catalog search, and picker UI.

These are coherent feature areas, but their current size and direct store coupling make state transitions and provider replacement hard to test. Extract presentational controls and dialogs while keeping orchestration in feature containers.

### 7. CONFIRMED — interactive controls are nested inside other interactive elements

`MediaCard` renders a `<button>` inside a `<Link>` at `src/components/MediaCard.tsx:19-43`. `TrackRow` renders a `div role="button"` containing buttons and links at `src/components/TrackRow.tsx:41-161`. The mobile `PlayerBar` puts `span role="button"` controls inside a `<button>` at `src/components/PlayerBar.tsx:169-222`.

Impact: keyboard focus, activation, and assistive-technology semantics depend on event propagation and `preventDefault` details. Split row/card navigation from sibling action controls, or use one semantic interactive owner with separately accessible controls.

### 8. CONFIRMED — data-model assumptions are stronger than the TypeScript types

`AlbumView` calls `tracks[0].id` without checking for an empty/invalid album at `src/components/AlbumView.tsx:35-39`. `HomePage.playAlbum` similarly uses `album.trackIds[0]` at `src/app/page.tsx:32-35`, and `HomePage` assumes `c.playlistIds[0]` exists at `src/app/page.tsx:78-80`. The current fixtures satisfy these assumptions, but `Album.trackIds` and `Category.playlistIds` are ordinary arrays that permit empty values. Either validate these invariants at the repository boundary or make the UI guard them.

### 9. CONFIRMED — no automated tests cover the most stateful code

`package.json:6-18` defines no test script, and the repository has no checked-in test files. The README explicitly records manual verification only at `README.md:25-35`. The complex transitions in `usePlayerStore` (`playContext`, `next`, `previous`, `onTrackEnded`) and mutations in `useLibraryStore` therefore have no regression protection; the shuffle defect above is a concrete example of the risk.

## LOW

### 1. CONFIRMED — the Sidebar playlist filter is dead logic

`Sidebar` computes `visible` as `filter === "all" ? allPlaylists : allPlaylists` at `src/components/Sidebar.tsx:19-22`. Selecting “Playlists” cannot change the output. Remove the filter or implement the intended distinction before adding more navigation states.

### 2. CONFIRMED — a broad client-side cast hides an event-target assumption

`KeyboardShortcuts.onKeyDown` casts `e.target` directly to `HTMLElement` at `src/components/KeyboardShortcuts.tsx:21-24`. The code only needs a small type guard for editable targets; the cast is unnecessary and obscures the fact that `EventTarget` is not guaranteed to expose `tagName` or `isContentEditable`.

### 3. CONFIRMED — generated playlist IDs depend on millisecond uniqueness

`createPlaylist` uses `up-${Date.now()}` at `src/stores/library-store.ts:67`. Two calls in the same millisecond can collide, affecting React keys and playlist routing. Use a collision-resistant client ID or a server-issued ID when persistence becomes account-backed.

### 4. CONFIRMED — `tsconfig` permits unnecessary surface area for this TypeScript-only repo

`allowJs: true` is enabled at `tsconfig.json:4`, although the source tree contains no JavaScript application files. `noUncheckedIndexedAccess` is also absent, which contributes to the unsafe array assumptions described above. Tightening compiler options would make the existing domain model more honest.

## GOOD DECISIONS

- CONFIRMED: The route tree is small and legible: the root layout plus `/`, `/search`, `/library`, `/collection/tracks`, and the three dynamic entity routes are easy to locate. The dynamic page wrappers use the Next.js 16 `Promise<{ id: string }>` params form (`src/app/album/[id]/page.tsx:3-5`, and equivalents).
- CONFIRMED: `RootLayout` remains a server component with metadata and viewport declarations (`src/app/layout.tsx:1-37`), while `AppShell` is isolated as a client shell (`src/components/AppShell.tsx:1-30`). Passing `children` through the shell is a sound composition point for preserving server-rendered route content later.
- CONFIRMED: Reuse is present and appropriately visible in `MediaCard`, `TrackRow`, `EntityHeader`, and `HorizontalShelf`; album, artist, playlist, search, home, and library surfaces share these primitives rather than duplicating all markup.
- CONFIRMED: The stores use immutable array updates for normal like/follow/save/queue operations (`src/stores/player-store.ts:73-161`, `src/stores/library-store.ts:44-116`), and the player keeps UI state centralized instead of making each control own a separate playback state.
- CONFIRMED: `PlayerEngine` cleans up its `timeupdate` and `ended` listeners and uses a cancellation flag to avoid installing stale generated audio (`src/components/PlayerEngine.tsx:25-37,39-70`).
- CONFIRMED: TypeScript is strict, there are no `any` matches in `src`, and fresh `npm run lint` plus `npx tsc --noEmit --incremental false` completed with exit code 0. The project also makes a clear legal/demo-mode distinction in `README.md`, `NOTICE.md`, and `src/lib/synth-audio.ts`.

## RECOMMENDED REPAIRS

1. Repair and test the player state machine first. Define explicit queue invariants, make shuffle keep a valid current position, and test next/previous/repeat/manual-queue/end transitions independently of React.
2. Create a real provider contract: normalized catalog/search/entity methods, library mutations, and a playback engine interface. Implement `DemoProvider` using the current fixtures and keep Spotify OAuth/Web Playback SDK code in a separate adapter/server boundary. Remove direct `demo-data` imports from UI components.
3. Make persisted state deliberate: version a serializable library DTO, add migration/corruption handling, expose hydration status from one place, and gate every persistence-dependent consumer consistently.
4. Move route data lookup to server pages as provider integration begins. Pass serializable entity data into small client controls for likes, follow, playlist edits, and playback commands; add `loading.tsx`, `error.tsx`, and `not-found.tsx` at the relevant route levels.
5. Split `PlayerBar`, `NowPlayingPanel`, and `PlaylistView` into state/orchestration containers plus presentational controls/dialogs. Remove nested interactive markup and give each action a single semantic owner.
6. Harden domain boundaries: make demo fixtures immutable, validate all referenced IDs and reorder indices, guard empty collections, consider `noUncheckedIndexedAccess`, and replace the `Date.now()` ID with a collision-resistant strategy.
7. Define audio resource ownership and failure behavior: catch synthesis/load failures, handle `HTMLAudioElement` errors, cancel or ignore obsolete renders, and revoke object URLs when no longer needed.
8. Add a small automated suite covering store transitions, persisted-state hydration, provider mapping, empty/unknown entities, and the primary route/player interactions. Keep the successful lint/type checks as CI gates, but do not treat them as behavioral coverage.
