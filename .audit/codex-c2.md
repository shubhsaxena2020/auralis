# Auralis Player / State / Persistence Audit

Scope: read-only audit of the requested player, queue, audio synthesis, and library persistence paths. No files other than this report were changed.

Overall assessment: the store is small and understandable, but the player has several state-machine failures at the boundary between synchronous Zustand state and asynchronous `HTMLAudioElement`/Web Audio work. Shuffle playback, repeat-one, rapid track changes, and some OS-level controls are not reliable. There are no confirmed data-security issues or release-blocking data-loss issues in this scope.

## BLOCKERS

None confirmed.

## HIGH

### H1. Shuffle order omits the current track, so shuffled playback stops after one track

- **Location:** `src/stores/player-store.ts:73-85` (`playContext`), `:104-114` (`next`); `src/components/NowPlayingPanel.tsx:21-23` (`QueueList`).
- **Status:** **CONFIRMED**.
- **Why:** When shuffle is enabled, `shuffledQueue` is built from every context ID except `trackId`. `next()` then looks up the current ID in that array. For the first shuffled track, `indexOf(currentTrackId)` is `-1`, so repeat-off playback has no successor and stops. The queue panel also shows no `upNext` for the same reason.
- **Deterministic reproduction:** Open an album or playlist with at least two tracks, enable Shuffle (or use Shuffle play), then press Next or let the first track end. `currentTrackId` is absent from `shuffledQueue`, `next()` sets `isPlaying: false`, and the remaining tracks are not reached. Toggling shuffle on during any track reproduces the same failure on the next transition.
- **Impact:** Shuffle play is functionally limited to the selected track; automatic playback and the queue display disagree with the intended order.
- **Repair:** Represent one complete playback order that includes the current track at a known cursor position, or maintain an explicit queue cursor. Rebuild the order/cursor atomically when shuffle is toggled or a context starts; do not infer the cursor with `indexOf` on an array that intentionally excludes the current item.

### H2. Async track loading races with play state and stale audio operations

- **Location:** `src/components/PlayerEngine.tsx:39-70` (async track load), `:72-83` (play/pause effect), `:25-37` (single-element listeners).
- **Status:** **CONFIRMED** code race; the exact browser error returned by an empty-source `play()` is environment-dependent, but the unguarded ordering and state updates are present.
- **Why:** A `currentTrackId` change sets `isPlaying: true` synchronously. The play effect immediately calls `audio.play()` before the async `synthTrackUrl()` callback assigns the new `src`. Its rejection handler unconditionally sets the global player state to paused. Later, the synth callback unconditionally calls `audio.play()` without checking the current `isPlaying` value or request generation. Neither play rejection handler checks which track initiated it. While a new URL is pending, the same element can still contain and play the old source; its time and ended events continue to update/advance the global store.
- **Deterministic reproduction:** (1) Click a track in a browser where `play()` on an empty source is rejected or autoplay is blocked. The initial play effect can set `isPlaying` false; when synthesis resolves, the load callback can play while the UI remains paused, or can re-trigger another blocked play without a state-generation check. (2) Start A, immediately select B before synthesis completes, then delay B's synthesis in DevTools or by CPU throttling. A stale play rejection can set B's state to paused, and an old-source `ended` event can call `next()` against B's store state before B's source is installed.
- **Impact:** UI/audio desynchronization, skipped tracks, wrong progress, and nondeterministic behavior under rapid clicking or slow synthesis.
- **Repair:** Give every load/play request a monotonically increasing generation; pause/clear or otherwise invalidate the old media before changing tracks; only commit `src`, recently-played state, and play results if the generation and current track still match. Start playback only after the source is installed and only when the latest state requests playback. Handle load/error events separately from play-promise failures.

### H3. Repeat-one sets store state but does not restart the ended audio element

- **Location:** `src/stores/player-store.ts:143-149` (`onTrackEnded`); `src/components/PlayerEngine.tsx:91-96` (seek effect), `:72-83` (play effect).
- **Status:** **CONFIRMED**.
- **Why:** On `ended`, repeat-one sets `seekRequest: 0`, `progress: 0`, and `isPlaying: true`. The audio element is already paused/ended. Setting `currentTime` does not start playback, and `isPlaying` was already true, so the play effect does not rerun.
- **Deterministic reproduction:** Play any track, set Repeat to One, and let it reach the end. The store remains `isPlaying: true` and progress returns to zero, but the native audio element remains ended/paused and no second pass plays.
- **Impact:** Repeat-one appears enabled but silently stops after one pass.
- **Repair:** Handle repeat-one as an explicit engine command that seeks to zero and calls `play()` on the same generation, or make the state transition false-to-true and let a single coordinated engine path perform the restart.

### H4. Media Session `play` and `pause` actions are both wired to a toggle

- **Location:** `src/components/PlayerEngine.tsx:98-107`.
- **Status:** **CONFIRMED**.
- **Why:** An OS/browser `pause` action must force paused state and `play` must force playing state. Both handlers call `s.togglePlay()`, so an action delivered while the app is already in the requested state reverses it.
- **Deterministic reproduction:** With a track paused, invoke the browser/OS Media Session `pause` action; the store toggles to playing. With a track playing, invoke `play`; the store toggles to paused. The same occurs if an OS sends a duplicate action.
- **Impact:** Lock-screen, headset, and OS transport controls can do the opposite of what the user requested.
- **Repair:** Wire `play` to an idempotent `setIsPlaying(true)` and `pause` to `setIsPlaying(false)`. Let the engine handle any resulting play rejection and state correction.

### H5. Persisted library data is read during the first client render without a universal hydration gate

- **Location:** `src/stores/library-store.ts:32-118` (default synchronous `persist` store); `src/lib/use-library-hydrated.ts:6-10`; unguarded consumers include `src/components/PlayerBar.tsx:53-54`, `src/components/TrackRow.tsx:31-36`, `src/components/NowPlayingPanel.tsx:73-79`, `src/app/search/page.tsx:15-18,57-77`, and `src/components/PlaylistView.tsx:14,29`.
- **Status:** **CONFIRMED** SSR mismatch risk.
- **Why:** The library store can rehydrate from `localStorage` on the client before these components' first client render, while server rendering sees the empty defaults. The helper gates the Home and Liked Songs content, but it does not gate shared like buttons, search history, or persisted user playlists.
- **Deterministic reproduction:** Put a liked track, search query, or user playlist in the `auralis-library` localStorage entry, then hard-refresh a server-rendered route. The server HTML has an unliked button/no search history/no user playlist, while the first client render can have the persisted value. Next may recover by replacing the subtree, but a hydration mismatch warning or visible flash is expected risk.
- **Impact:** Hydration warnings, incorrect first-frame UI, and route-specific flicker or replacement of persisted playlist content.
- **Repair:** Use one hydration strategy consistently: either `skipHydration` plus an app-level rehydrate gate, or render all persistence-dependent UI behind a single mounted/hydrated boundary. Do not rely on a page-local helper while shared shell components read the persisted store directly.

## MEDIUM

### M1. Repeat-context fails for a one-track context because the track ID does not change

- **Location:** `src/stores/player-store.ts:104-121` (`next`); `src/components/PlayerEngine.tsx:39-70` (track effect depends on `[currentTrackId]`).
- **Status:** **CONFIRMED**.
- **Why:** At the end of a one-track context with repeat-context, `next()` selects `order[0]`, which is the same `currentTrackId`. The store updates progress/history, but the engine's track-loading effect does not rerun because the ID is unchanged; the ended element is not explicitly played.
- **Deterministic reproduction:** Start a single-track context such as a Continue Listening item (`HomePage` calls `playContext(t.id, [t.id], ...)`), set Repeat to Context, and let it end. The store points at the same ID but the ended audio does not restart.
- **Impact:** Repeat-context behaves differently for single-track contexts and is effectively a stop.
- **Repair:** Use a playback-instance/generation token for same-ID restarts, or centralize end handling in the engine so a same-ID repeat explicitly resets and plays the element.

### M2. Synthesis failures are unhandled and rejected cache entries are permanent

- **Location:** `src/components/PlayerEngine.tsx:46-55`; `src/lib/synth-audio.ts:49-84`.
- **Status:** **CONFIRMED** missing failure path; actual failure depends on browser Web Audio support or a rendering/decoding error.
- **Why:** `synthTrackUrl(...).then(...)` has no rejection handler. A failed `OfflineAudioContext` render becomes an unhandled rejection, leaves `isPlaying` true, and does not set the player error. The rejected promise remains in the module cache, so retrying the same seed/duration returns the same failure forever.
- **Deterministic reproduction:** In a test/browser console, make `OfflineAudioContext` unavailable or make `startRendering()` reject, then select a track. Observe no player error and an unhandled rejection. Restore the API and select the same track again; the cached rejected promise is reused.
- **Impact:** Playback can become permanently unavailable for a track/session with no recoverable UI state.
- **Repair:** Catch synthesis failures, remove failed entries from `cache`, set a user-visible error, and reset play state. Add an audio `error` listener for failures after the blob URL is assigned.

### M3. Recently played records selection and synthesis completion, not confirmed playback

- **Location:** `src/components/PlayerEngine.tsx:46-50`; `src/stores/library-store.ts:107-110`.
- **Status:** **CONFIRMED** behavior.
- **Why:** `pushRecentlyPlayed(track.id)` runs before `audio.play()` and before its promise resolves. Selecting a track that is immediately paused, blocked by autoplay, or superseded by another track can still add it to persisted recently played.
- **Deterministic reproduction:** Select a new track and immediately pause it or use a browser that rejects autoplay; inspect the `auralis-library` localStorage value. The track is added even though playback did not start.
- **Impact:** “Continue Listening” and recent history contain tracks the user did not actually hear; persistence amplifies the incorrect event.
- **Repair:** Record on successful play, or after a defined minimum playback threshold, with per-track/generation deduplication. Decide explicitly whether “selected” or “actually played” is the product semantics.

### M4. Pending seek requests can be applied to the next track

- **Location:** `src/stores/player-store.ts:73-85` (`playContext` does not clear `seekRequest`), `:154-155` (`seek`), and `src/components/PlayerEngine.tsx:91-96`.
- **Status:** **CONFIRMED** race path.
- **Why:** `seekRequest` is a single global command but is not associated with a track or playback generation. A seek queued for A can survive a rapid A-to-B transition and be applied after B becomes the current source.
- **Deterministic reproduction:** While A is playing, drag/click the seek slider and immediately select B before the seek effect flushes. If the pending request remains non-null, the engine assigns A's requested time to B and then clears the request.
- **Impact:** New tracks can start at an unexpected offset and progress can momentarily disagree with the selected track.
- **Repair:** Store seek requests with a track/generation, clear them on track transitions, and reject requests whose generation no longer matches.

### M5. Previous-track behavior forces playback and has an exact-boundary ambiguity

- **Location:** `src/stores/player-store.ts:124-141` (`previous`).
- **Status:** **CONFIRMED** behavior; product expectation for the exact 3-second boundary should be specified.
- **Why:** If progress is greater than 3 seconds, Previous rewinds the current track but preserves the paused/playing state. At 3.0 seconds or less it pops history and unconditionally sets `isPlaying: true`, so a paused player starts the previous track. The strict `> 3` test also treats exactly 3.0 seconds as “go previous,” not “restart.”
- **Deterministic reproduction:** Play A, advance to B, pause B within 3 seconds, and press Previous: A starts playing. Then repeat at exactly 3.0 seconds with history available: the previous history item is selected rather than the current track being restarted.
- **Impact:** Previous is not state-preserving and the threshold is not unambiguous to users.
- **Repair:** Preserve the prior `isPlaying` value when moving to history, and choose/document `>= 3` versus `> 3` (prefer a named constant plus a small tolerance for timeupdate granularity).

### M6. Editing a playlist does not update the active playback context

- **Location:** `src/components/PlaylistView.tsx:101-113,138-140`; `src/stores/library-store.ts:82-105`; `src/stores/player-store.ts:76-80`.
- **Status:** **CONFIRMED** implementation behavior; whether a playback context is intended as a snapshot is an unspecified product contract.
- **Why:** `playContext` copies the playlist's current track ID array into player state. Later add/remove/reorder/delete operations update the library store only. The active player's context and shuffled order remain the old snapshot.
- **Deterministic reproduction:** Start a user playlist, open its editor, remove the next track or add a new track, then press Next. The player follows the old context rather than the edited playlist. Deleting the playlist also leaves its old tracks playable.
- **Impact:** The queue panel and playlist page can describe different queues; users cannot predict whether edits affect ongoing playback.
- **Repair:** Decide snapshot versus live-context semantics. For live semantics, subscribe to the active source and reconcile context/shuffle/cursor on playlist mutations; for snapshot semantics, label or document that current playback is frozen.

### M7. Invalid IDs are allowed into all queue types and leave the engine in a playing state

- **Location:** `src/stores/player-store.ts:73-85,93-121,167-170`; `src/components/PlayerEngine.tsx:41-43`.
- **Status:** **CONFIRMED** for the exposed store behavior; normal demo catalog inputs happen to be valid.
- **Why:** `playContext` and `addToQueue` accept arbitrary strings. `next()` can select an invalid ID, while the engine returns early when `getTrack()` is falsy without clearing `isPlaying`, error, or the invalid queue entry.
- **Deterministic reproduction:** In the browser console call `usePlayerStore.getState().playContext("known-id", ["known-id", "not-real"], { type: "search", id: "x" })`, then press Next. The current ID becomes `not-real`, the engine does no load, and the store can remain playing. A malformed persisted playlist produces the same result through the playlist entry point.
- **Impact:** One stale/corrupt queue item can strand playback and make subsequent controls operate on a nonexistent track.
- **Repair:** Validate/filter IDs at every queue ingress, or have the engine report and skip invalid IDs. Never leave `isPlaying: true` after a failed track lookup.

### M8. Media Session handlers are not removed and playback position/status are not synchronized

- **Location:** `src/components/PlayerEngine.tsx:98-108`.
- **Status:** **CONFIRMED** lifecycle gap; OS presentation impact is browser-dependent.
- **Why:** The effect installs global Media Session handlers but returns no cleanup. It also never updates `navigator.mediaSession.playbackState` or position state as progress/duration changes, and only registers `seekto`, not optional `seekbackward`/`seekforward` actions.
- **Deterministic reproduction:** Mount PlayerEngine, invoke a Media Session action, unmount it (or hot-reload/replace the shell), and invoke the action again: the global handler remains installed. While playing, inspect the OS/browser media control state while the app pauses/ends or progress changes; the app provides no explicit synchronization.
- **Impact:** Stale controls can target an unmounted player, and lock-screen controls can show stale play state/position.
- **Repair:** Register handlers with cleanup/reset to `null`, use idempotent actions, and update playback state/position when player state changes. Add seek backward/forward if those controls are part of the supported surface.

### M9. The blob URL cache retains every generated audio URL for the life of the page

- **Location:** `src/lib/synth-audio.ts:49-54,56-84`.
- **Status:** **CONFIRMED** memory-retention issue.
- **Why:** Every successful render creates a `URL.createObjectURL()` result and stores its resolved promise permanently. No URL is revoked and no cache eviction exists.
- **Deterministic reproduction:** Play each distinct track/duration, then repeat with additional distinct seeds/durations; the `cache` map grows and each blob URL remains reachable until page teardown. A larger catalog or dynamic seeds makes the growth unbounded.
- **Impact:** Audio buffers/blob URLs accumulate in long-lived tabs and can increase memory use.
- **Repair:** Track active/previous URLs, revoke URLs when no longer used, and add bounded eviction or explicit lifecycle cleanup. Do not revoke an URL while it is still the current `audio.src`.

## LOW

### L1. Mute at zero produces an “unmuted” but still silent state

- **Location:** `src/stores/player-store.ts:156-157`; `src/components/PlayerBar.tsx:150-160`.
- **Status:** **CONFIRMED** behavior.
- **Why:** `setVolume(0)` sets `muted: true`; `toggleMute()` only flips the boolean and does not restore a prior nonzero volume. Unmuting after a zero-volume slider value leaves `audio.volume` at zero while the UI reports unmuted.
- **Deterministic reproduction:** Drag volume to zero, then click the button labelled Unmute. The state is now unmuted but remains silent until volume is changed.
- **Impact:** Mute semantics are confusing at the lower bound.
- **Repair:** Preserve `lastAudibleVolume`, or make zero-volume and mute distinct states with explicit UI behavior.

### L2. Store setters do not enforce progress, duration, volume, or seek invariants

- **Location:** `src/stores/player-store.ts:152-157`; `src/components/PlayerEngine.tsx:91-96`; `src/components/PlayerBar.tsx:124-134`.
- **Status:** **CONFIRMED** invariant gap; normal range input values are bounded by the UI.
- **Why:** `seek`, `setVolume`, `setDuration`, and `setProgress` accept arbitrary numbers. Media Session `seekto` passes its value directly, so negative or beyond-duration values can throw from `audio.currentTime` or leave an invalid progress value.
- **Deterministic reproduction:** Invoke the Media Session `seekto` action with `seekTime: -1` or a value greater than the duration, or call `usePlayerStore.getState().seek(-1)`. The store records the invalid value and the engine attempts to assign it without a guard.
- **Impact:** External controls can cause uncaught DOM exceptions and invalid slider/UI state.
- **Repair:** Clamp finite values at the store/engine boundary; use duration-aware clamping and reject NaN/infinite input.

### L3. End-of-context leaves the last track selected with stale duration

- **Location:** `src/stores/player-store.ts:112-114`; `src/components/PlayerEngine.tsx:41-45`; `src/components/PlayerBar.tsx:56-60,123-135`.
- **Status:** **CONFIRMED** state behavior; retaining the last track may be intentional.
- **Why:** When repeat-off playback reaches the end, `next()` sets `isPlaying: false` and `progress: 0` but keeps `currentTrackId` and `duration`. The bar continues to display the ended track, and a later Play depends on native media behavior at the ended position rather than an explicit restart policy.
- **Deterministic reproduction:** Play the final track of a context with repeat off and let it end. The UI still shows that track and its duration, with a paused Play button and zero progress.
- **Impact:** The stopped state is ambiguous and restart behavior is browser/media-element dependent.
- **Repair:** Explicitly define end-of-context behavior; either keep the last track and explicitly restart from zero on Play, or clear the current track/duration.

## GOOD DECISIONS

- `player-store.ts:93-102` consumes manual queue items before context order, and `NowPlayingPanel.tsx:27-65` presents manual queue separately from context up-next. That is a clear, inspectable precedence model.
- `player-store.ts:75,98,118,130-139` bounds history to 50 and pops it on Previous, giving the back-stack deterministic memory behavior. History is intentionally in-memory rather than mixed into the persisted library record.
- `library-store.ts:42-48` and `:107-110` use functional updates and deduplicate/cap recently-played entries, which avoids lost updates from rapid like/recent actions.
- `PlayerEngine.tsx:32-35` correctly removes the `timeupdate` and `ended` listeners in its effect cleanup. The single audio element is centralized rather than recreated by visual player components.
- `PlayerEngine.tsx:44,66-68` has a cancellation flag that prevents an older synthesis promise from assigning its URL after a later track effect has cleaned it up. This is useful protection, although it needs to be extended to the play/error/event generation paths.
- The Home and Liked Songs pages use `useLibraryHydrated()` before rendering persisted recently-played/liked-dependent content (`src/app/page.tsx:19-30`, `src/app/collection/tracks/page.tsx:12-19`). The approach is directionally correct; the same boundary needs to cover the shared shell and other library consumers.
- Playlist/album/artist/search entry points all funnel through `playContext`, keeping source context metadata and queue construction in one store action rather than duplicating transition logic.

## RECOMMENDED REPAIRS

1. Make playback transitions generation-safe. Add a playback instance ID/cursor, pause and invalidate the old source before switching, install the new source, then perform one guarded play operation based on the latest state. Guard `timeupdate`, `ended`, synthesis completion, and every `play()` rejection with that generation.
2. Redesign shuffle around a complete order plus cursor (or include the current item at position zero). Update the cursor atomically on context start and when shuffle changes; make QueueList consume the same derived order used by `next()`.
3. Implement repeat-one and same-ID repeat-context as explicit engine restart commands, not only store seeks. Preserve paused state for Previous and make the 3-second boundary a named, tested rule.
4. Fix Media Session idempotency and lifecycle: force play/pause, clean up handlers, and synchronize playback state and position.
5. Add a single app-level persistence hydration boundary, or configure explicit delayed rehydration, so every component that reads `useLibraryStore` has the same server/client initial state.
6. Catch synthesis and media errors, remove failed synthesis promises from the cache, validate queue IDs, and make end-of-context/restart behavior explicit.
7. Define whether active playlist playback is a snapshot or live view, then either reconcile edits or communicate snapshot semantics. Add automated state-machine tests for shuffle, repeat, rapid A/B selection, previous threshold, invalid IDs, queue edits, hydration, and Media Session actions.
