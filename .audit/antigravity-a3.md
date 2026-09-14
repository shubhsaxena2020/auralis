# ADVERSARIAL QA SECURITY & STABILITY AUDIT REPORT
**Target System:** `https://auralis-rho.vercel.app` (Production Deployment)  
**Source Cross-Reference:** `/c/Users/shubh/Projects/auralis` (`C:\Users\shubh\Projects\auralis`)  
**Audit Date:** 2026-09-13  
**Auditor:** Hostile / Adversarial QA Automation Engineer  
**Tooling Utilized:** Real-time Browser Automation (Playwright MCP against live production instance) + Local Static Source Code Analysis  
**Output Target:** `.audit/antigravity-a3.md`

---

## 1. Executive Summary

A comprehensive, hostile adversarial audit was executed against the live production deployment of **Auralis** (`https://auralis-rho.vercel.app`). All 20 assigned break sequences were systematically executed via live browser automation and cross-referenced with exact lines of code in `src/stores/player-store.ts`, `src/stores/library-store.ts`, `src/components/PlayerEngine.tsx`, `src/components/PlaylistView.tsx`, `src/components/NowPlayingPanel.tsx`, `src/components/TrackRow.tsx`, and `src/components/KeyboardShortcuts.tsx`.

The application exhibits catastrophic state desynchronization, fatal application crashes resulting in permanent client bricking, architectural SSR-hydration failures, and multiple blocker bugs in core transport mechanisms (specifically shuffle and queue traversal).

### Severity Breakdown:
- **BLOCKER (2)**: 
  - **Sequence 10**: Shuffle enables an impossible lookup condition that causes playback to abort immediately on transition.
  - **Sequence 20**: Corrupted or schema-mismatched `localStorage` triggers an unhandled `TypeError` that permanently crashes the application with a unrecoverable Next.js error boundary screen.
- **HIGH (5)**:
  - **Sequence 4**: State hijacking — switching tracks while paused unconditionally forces auto-play, stripping user playback intent.
  - **Sequence 7**: Shuffle completely blanks out the Queue panel, falsely displaying "Queue is empty."
  - **Sequence 11**: Queue exhaustion drops playlist context; manual queue items cause subsequent playlist playback to abort.
  - **Sequence 12**: SSR-hydration flaw — liked tracks loaded from `localStorage` fail to hydrate on direct page visits, rendering unliked hearts on track rows.
  - **Sequence 19**: Focus trap & overlay failure — dialog modals (`Add songs`, `Confirm delete`) and context menus completely ignore the `Escape` key.
- **MEDIUM (3)**:
  - **Sequence 1**: Double `play()` invocation on track load; asynchronous audio synthesis race condition can desynchronize UI and audio state.
  - **Sequence 5**: Mute trap — unmuting from zero volume fails to restore audible sound while flipping button state to "Mute".
  - **Sequence 17**: Responsive layout collapse — mobile viewports omit Queue panel rendering, completely hiding the queue from mobile users.
- **LOW (10)**:
  - Sequences 2, 3, 6, 8, 9, 13, 14, 15, 16, 18.

---

## 2. Findings Matrix

| Sequence | Title | Severity | Status | Code Reference | Impact Summary |
|---|---|---|---|---|---|
| **01** | Rapid play/pause repeatedly | **MEDIUM** | **CONFIRMED** | `PlayerEngine.tsx#L51,L76` | Double play call on track init; race condition between pending synth audio and pause. |
| **02** | Rapid next/previous repeatedly | **LOW** | **CONFIRMED** | `player-store.ts#L112-L141` | Playlist boundary halts; previous steps through history cleanly; rapid clicks handled by promise cleanup. |
| **03** | Rapid seek near end of track | **LOW** | **CONFIRMED** | `PlayerBar.tsx#L125`, `PlayerEngine.tsx#L29` | Seek restricted to 1s integer steps; track end cleanly transitions to next track. |
| **04** | Switch tracks while paused vs playing | **HIGH** | **CONFIRMED** | `player-store.ts#L81,L99,L138` | Switching tracks while paused unconditionally forces auto-play. |
| **05** | Toggle volume/mute repeatedly | **MEDIUM** | **CONFIRMED** | `player-store.ts#L156-L157` | Setting volume to 0 then clicking Unmute leaves volume at 0 and sound muted. |
| **06** | Page refresh mid-playback & direct routes | **LOW** | **CONFIRMED** | `player-store.ts#L54` | Ephemeral in-memory store; refresh resets playback to "Nothing playing". Direct routes render valid fallback. |
| **07** | Open Queue panel as track changes | **HIGH** | **CONFIRMED** | `NowPlayingPanel.tsx#L21-L24`, `player-store.ts#L161` | When shuffle is active, Queue panel falsely displays "Queue is empty." |
| **08** | Add currently-playing track to queue repeatedly | **LOW** | **CONFIRMED** | `player-store.ts#L167` | No deduplication; allows infinite duplicate queueing of the same track. |
| **09** | Remove queued tracks & clear queue | **LOW** | **CONFIRMED** | `player-store.ts#L168-L170` | Index filtering and clearQueue work as expected. |
| **10** | Toggle shuffle & repeat repeatedly | **BLOCKER** | **CONFIRMED** | `player-store.ts#L104-L115,L161` | Pressing Next with Shuffle enabled immediately halts playback due to `-1` index lookup. |
| **11** | Playlist + manual queue + previous | **HIGH** | **CONFIRMED** | `player-store.ts#L105-L113,L124` | Exhausting manual queue aborts playlist playback; previous gets trapped if duration > 3s. |
| **12** | Like/unlike track repeatedly then reload | **HIGH** | **CONFIRMED** | `TrackRow.tsx#L35`, `use-library-hydrated.ts` | Saved liked songs do NOT reflect liked state on direct album/playlist page load. |
| **13** | Playlist CRUD & reload persistence | **LOW** | **CONFIRMED** | `library-store.ts#L66-L105` | Create, rename, delete, add/remove tracks cleanly persist to localStorage. |
| **14** | Rapid search queries & stale results | **LOW** | **CONFIRMED** | `search/page.tsx#L20-L29` | 250ms debounce drops rapid typing; pauses > 250ms pollute search history with substrings. |
| **15** | Navigate away while search is in flight | **LOW** | **CONFIRMED** | `search/page.tsx#L22` | Pure synchronous in-memory search; unmount cleanup cancels timer without memory leaks. |
| **16** | Browser Back/Forward across routes | **LOW** | **CONFIRMED** | `AppShell.tsx#L12-L30` | Client-side navigation maintains continuous audio playback; hard navigations reset player. |
| **17** | Window resize with Now Playing or Queue open | **MEDIUM** | **CONFIRMED** | `NowPlayingPanel.tsx#L184` | Resizing to mobile when Queue is open completely hides queue with no mobile access. |
| **18** | Space key inside search input | **LOW** | **CONFIRMED** | `KeyboardShortcuts.tsx#L24,L38` | `INPUT` tag check blocks transport hijacking; space inputs literal space character. |
| **19** | Escape key to close open overlays | **HIGH** | **CONFIRMED** | `PlaylistView.tsx#L145,L169`, `TrackRow.tsx#L105` | "Add songs" modal, "Confirm delete" modal, and TrackRow menus ignore Escape key. |
| **20** | Clear localStorage & malformed state reload | **BLOCKER** | **CONFIRMED** | `library-store.ts#L48`, `Sidebar.tsx#L21` | Malformed/null state in localStorage causes fatal unhandled TypeError crashing entire app. |

---

## 3. Deep-Dive Sequence Audit Reports

### Sequence 01: Rapidly click play/pause repeatedly
- **Severity:** `MEDIUM`
- **Status:** `CONFIRMED`
- **Observed Behavior:**
  When clicking Play/Pause 10–20 times rapidly (50ms interval down to 5ms interval), the UI transport button rapidly flips between "Play" and "Pause" labels, and the underlying `HTMLAudioElement` receives consecutive `.play()` and `.pause()` calls. However, on initial track playback, **two consecutive `play()` calls** are dispatched within 400ms:
  - First `play()` at `t = 10944.4ms` (with `audio.paused = true`)
  - Second `play()` at `t = 11343.5ms` (with `audio.paused = false`)
- **Code Reference & Root Cause:**
  In [`src/components/PlayerEngine.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/PlayerEngine.tsx#L46-L55) and [`src/components/PlayerEngine.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/PlayerEngine.tsx#L72-L83):
  ```tsx
  // Effect 1: Triggered on currentTrackId change
  synthTrackUrl(track.id, track.duration).then((url) => {
    if (cancelled) return;
    audio.src = url;
    audio.currentTime = 0;
    pushRecentlyPlayed(track.id);
    audio.play().catch(() => { ... }); // <-- Call 2
  });

  // Effect 2: Triggered synchronously on isPlaying change
  useEffect(() => {
    if (isPlaying) {
      audio.play().catch(() => { ... }); // <-- Call 1
    } else {
      audio.pause();
    }
  }, [isPlaying, currentTrackId]);
  ```
  Additionally, `synthTrackUrl(...).then(...)` calls `audio.play()` unconditionally without checking `usePlayerStore.getState().isPlaying`. If a user starts playback and rapidly clicks pause before `synthTrackUrl` finishes rendering the synthesized WAV buffer, the promise resolves and calls `audio.play()`, causing audio to audibly play in the background while the UI displays the paused state ("Play" button icon).
- **Remediation:**
  Guard `audio.play()` inside `synthTrackUrl.then(...)` with `if (!usePlayerStore.getState().isPlaying) return;` and consolidate playback triggers to prevent duplicate `play()` calls.

---

### Sequence 02: Press next/previous repeatedly and rapidly
- **Severity:** `LOW`
- **Status:** `CONFIRMED`
- **Observed Behavior:**
  Rapidly pressing Next 10 times on the Focus playlist (`pl1`, 5 tracks: `Low Water` -> `Slow Static` -> `Paper Moon` -> `Two Winters` -> `Rearview`) quickly traversed to `Rearview`. On click 5, playback halted (`isPlaying: false`, button displayed "Play"). Rapidly pressing Previous 10 times traversed backwards through `s.history` until `Low Water` was reached, whereupon subsequent Previous clicks stayed on `Low Water` with `progress = 0`. Previous clicks revived playback (`isPlaying: true`).
- **Code Reference & Root Cause:**
  In [`src/stores/player-store.ts`](file:///C:/Users/shubh/Projects/auralis/src/stores/player-store.ts#L107-L121):
  ```ts
  if (idx >= 0 && idx < order.length - 1) {
    nextId = order[idx + 1];
  } else if (s.repeatMode === "context" && order.length > 0) {
    nextId = order[0];
  }
  if (!nextId) {
    set({ isPlaying: false, progress: 0 });
    return;
  }
  ```
  Rapid clicks cleanly cancel previous async audio generation in [`src/components/PlayerEngine.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/PlayerEngine.tsx#L67) via `cancelled = true`.

---

### Sequence 03: Seek rapidly near the end of a track
- **Severity:** `LOW`
- **Status:** `CONFIRMED`
- **Observed Behavior:**
  When seeking near the end of the track (e.g., track duration 209s, seeking to 206s -> 207s -> 208s -> 209s), the audio seek requests execute sequentially. Upon hitting 209s, the native `ended` event fires on `HTMLAudioElement`, calling `onTrackEnded()` which cleanly advances to the next track ("Paper Moon") and resets playback progress to `0:01`.
- **Code Reference & Root Cause:**
  In [`src/components/PlayerBar.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/PlayerBar.tsx#L125-L135):
  The `<input type="range" aria-label="Seek">` omits the `step` attribute. In HTML5 specifications, range inputs default to `step="1"`. Sub-second float values are rejected by the browser native control. When duration is reached, [`src/components/PlayerEngine.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/PlayerEngine.tsx#L29) dispatches `onTrackEnded()` -> `next()`.

---

### Sequence 04: Switch tracks while paused and while playing
- **Severity:** `HIGH`
- **Status:** `CONFIRMED`
- **Observed Behavior:**
  1. While playing: Switching tracks via Next, Previous, or clicking a TrackRow switches to the new track and continues playing.
  2. While paused: Clicking Next, Previous, or clicking any track in the tracklist **immediately starts playing audio** (`isPlaying` flips to `true`, transport button switches to "Pause", audio plays). It is structurally impossible in Auralis to select or cue up a track while remaining paused.
- **Code Reference & Root Cause:**
  In [`src/stores/player-store.ts`](file:///C:/Users/shubh/Projects/auralis/src/stores/player-store.ts):
  - Line 81 (`playContext`): `set({ currentTrackId: trackId, ..., isPlaying: true });`
  - Line 99 (`next`): `set({ currentTrackId: head, ..., isPlaying: true });`
  - Line 119 (`next` context): `set({ currentTrackId: nextId, ..., isPlaying: true });`
  - Line 138 (`previous`): `set({ currentTrackId: prevId, ..., isPlaying: true });`
  None of these actions inspect `s.isPlaying` before forcing `isPlaying: true`. Standard media player behavior requires preserving paused state when stepping tracks via next/prev or cueing tracks.
- **Remediation:**
  In `next()` and `previous()`, retain the existing playback state: `isPlaying: s.isPlaying`.

---

### Sequence 05: Toggle volume/mute repeatedly
- **Severity:** `MEDIUM`
- **Status:** `CONFIRMED`
- **Observed Behavior:**
  Rapidly toggling the Mute button flips `muted: true/false` and toggles slider value between `0` and `0.8`.
  **Edge Case Failure:** When a user manually drags the volume slider down to `0` (which triggers `setVolume(0)` -> `muted: true`), clicking the Unmute button toggles `muted` to `false`. However, `volume` remains `0`! 
  As a result:
  - Button `aria-label` flips to `"Mute"`
  - Slider remains at `0`
  - Icon remains `VolumeX`
  - Audio remains completely silent
  Clicking the button again sets `muted: true`, leaving the user permanently trapped in zero volume unless they manually discover and drag the slider.
- **Code Reference & Root Cause:**
  In [`src/stores/player-store.ts`](file:///C:/Users/shubh/Projects/auralis/src/stores/player-store.ts#L156-L157):
  ```ts
  setVolume: (v) => set({ volume: v, muted: v === 0 }),
  toggleMute: () => set((s) => ({ muted: !s.muted })),
  ```
  And in [`src/components/PlayerBar.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/PlayerBar.tsx#L59):
  ```tsx
  const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  ```
  `toggleMute` must restore a default volume (e.g., `0.25` or previous volume) if `volume === 0` when unmuting.

---

### Sequence 06: Refresh page mid-playback and on direct routes
- **Severity:** `LOW`
- **Status:** `CONFIRMED`
- **Observed Behavior:**
  - Refreshing mid-playback: The player immediately halts; PlayerBar reverts to `"Nothing playing"`. `currentTrackId`, queue, and playback progress are lost.
  - Direct route reloads: `/album/al1`, `/artist/ar1`, `/playlist/pl1` reload and render appropriate headers.
  - Invalid routes: `/album/nonexistent`, `/artist/nonexistent`, `/playlist/nonexistent` render `"This [entity] isn't available."` without crashing.
- **Code Reference & Root Cause:**
  `usePlayerStore` in [`src/stores/player-store.ts`](file:///C:/Users/shubh/Projects/auralis/src/stores/player-store.ts#L54) does not use Zustand `persist` middleware; player state is purely ephemeral. `demo-data.ts` getter helpers return `undefined` for invalid IDs.

---

### Sequence 07: Open the Queue panel exactly as a track changes
- **Severity:** `HIGH`
- **Status:** `CONFIRMED`
- **Observed Behavior:**
  During normal playback, opening the Queue panel displays upcoming songs ("Next from queue: Slow Static, Paper Moon...").
  **Severe Defect:** Whenever **Shuffle is enabled**, opening the Queue panel displays:
  ```
  Next from queue
  Queue is empty.
  ```
  Even with 5 songs remaining in the playlist, the Queue panel claims it is empty. Clicking Next continues to display "Queue is empty."
- **Code Reference & Root Cause:**
  In [`src/components/NowPlayingPanel.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/NowPlayingPanel.tsx#L21-L23):
  ```tsx
  const order = shuffleOn ? shuffledQueue : contextQueue;
  const idx = order.indexOf(currentTrackId ?? "");
  const upNext = idx >= 0 ? order.slice(idx + 1) : [];
  ```
  And in [`src/stores/player-store.ts`](file:///C:/Users/shubh/Projects/auralis/src/stores/player-store.ts#L161):
  ```ts
  shuffledQueue: !s.shuffle ? shuffle(s.contextQueue.filter((id) => id !== s.currentTrackId)) : []
  ```
  Notice that `shuffledQueue` explicitly **filters out** `s.currentTrackId`!
  Therefore, when `shuffleOn` is true:
  `order.indexOf(currentTrackId)` is **ALWAYS -1**!
  Because `idx === -1`, `idx >= 0` is false, and `upNext` is assigned `[]`. The Queue component renders `upNext.length === 0 && <li>Queue is empty.</li>`. The queue is broken by design whenever shuffle is active.
- **Remediation:**
  Do not filter out `currentTrackId` from `shuffledQueue`, or correctly index into `shuffledQueue` without relying on `indexOf(currentTrackId)`.

---

### Sequence 08: Add currently-playing track to queue repeatedly
- **Severity:** `LOW`
- **Status:** `CONFIRMED`
- **Observed Behavior:**
  Opening the TrackRow `...` menu and clicking "Add to queue" 3 times for the currently playing track ("Low Water") appends 3 duplicate instances of "Low Water" into `manualQueue`. The Queue panel renders:
  ```
  Next up in queue
  Low Water
  Low Water
  Low Water
  ```
- **Code Reference & Root Cause:**
  [`src/stores/player-store.ts`](file:///C:/Users/shubh/Projects/auralis/src/stores/player-store.ts#L167):
  ```ts
  addToQueue: (trackId) => set((s) => ({ manualQueue: [...s.manualQueue, trackId] })),
  ```
  There is no check preventing the user from queuing the currently active track or deduplicating entries.

---

### Sequence 09: Remove queued tracks and clear queue
- **Severity:** `LOW`
- **Status:** `CONFIRMED`
- **Observed Behavior:**
  In the Queue panel, clicking the `X` button on an individual queued item (at index 1) removes only that item, reducing count from 3 to 2. Clicking the "Clear" button flushes `manualQueue` to `[]` and removes the "Next up in queue" section completely.
- **Code Reference & Root Cause:**
  [`src/stores/player-store.ts`](file:///C:/Users/shubh/Projects/auralis/src/stores/player-store.ts#L168-L170):
  ```ts
  removeFromQueue: (index) => set((s) => ({ manualQueue: s.manualQueue.filter((_, i) => i !== index) })),
  clearQueue: () => set({ manualQueue: [] }),
  ```
  Index filtering and array clearing operate cleanly.

---

### Sequence 10: Toggle shuffle and repeat repeatedly during playback
- **Severity:** `BLOCKER`
- **Status:** `CONFIRMED`
- **Observed Behavior:**
  1. Start playing any playlist (e.g. Focus, `pl1`). Current track is "Low Water".
  2. Toggle Shuffle ON.
  3. Ensure Repeat is "off" (the default).
  4. Press Next (or let the song reach its natural end).
  **Result:** **Playback terminates immediately!** The song does not advance. The player pauses (`isPlaying: false`, play button flips to "Play"). The user is completely unable to listen to subsequent tracks.
- **Code Reference & Root Cause:**
  In [`src/stores/player-store.ts`](file:///C:/Users/shubh/Projects/auralis/src/stores/player-store.ts#L104-L115):
  ```ts
  const order = s.shuffle ? s.shuffledQueue : s.contextQueue;
  const idx = order.indexOf(s.currentTrackId ?? "");
  let nextId: string | null = null;
  if (idx >= 0 && idx < order.length - 1) {
    nextId = order[idx + 1];
  } else if (s.repeatMode === "context" && order.length > 0) {
    nextId = order[0];
  }
  if (!nextId) {
    set({ isPlaying: false, progress: 0 });
    return;
  }
  ```
  And in [`src/stores/player-store.ts`](file:///C:/Users/shubh/Projects/auralis/src/stores/player-store.ts#L161):
  ```ts
  shuffledQueue: !s.shuffle ? shuffle(s.contextQueue.filter((id) => id !== s.currentTrackId)) : []
  ```
  **The fatal flaw:**
  When Shuffle is enabled, `shuffledQueue` is generated by explicitly **excluding** `s.currentTrackId`.
  When `next()` executes:
  `order` is `s.shuffledQueue`.
  `order.indexOf(s.currentTrackId)` evaluates to **`-1`**!
  Therefore:
  - `idx >= 0 && idx < order.length - 1` is `false` (since `-1 >= 0` is false).
  - `s.repeatMode === "context"` is `false`.
  - `nextId` remains `null`.
  - `if (!nextId) { set({ isPlaying: false, progress: 0 }); return; }` is triggered.
  The player abruptly halts playback on the very first track transition under shuffle!
- **Remediation:**
  Store the shuffled queue containing all tracks and track the current shuffle pointer index directly, or include `currentTrackId` at index 0 of `shuffledQueue`.

---

### Sequence 11: Play playlist, queue extra songs, press previous multiple times
- **Severity:** `HIGH`
- **Status:** `CONFIRMED`
- **Observed Behavior:**
  1. Play Focus playlist (`pl1`, track 1: "Low Water").
  2. Navigate to album `al3` and manually queue 2 songs: "Cascade Theory" and "Drift Cipher".
  3. Press Next: "Cascade Theory" plays.
  4. Press Next: "Drift Cipher" plays.
  5. Press Next: `manualQueue` is now empty. **Playback stops dead!** The rest of the Focus playlist is dropped and never resumes.
  6. Press Previous: If playback duration has elapsed past 3 seconds, pressing Previous **never goes back to the previous track**; it repeatedly resets progress to `0:00` and stays on the same song.
- **Code Reference & Root Cause:**
  1. In [`src/stores/player-store.ts`](file:///C:/Users/shubh/Projects/auralis/src/stores/player-store.ts#L104-L114):
     When `manualQueue` is empty, `order` reverts to `s.contextQueue` (Focus playlist tracks).
     `s.currentTrackId` is "Drift Cipher" (from album `al3`).
     `s.contextQueue.indexOf("Drift Cipher")` returns **`-1`** because "Drift Cipher" was queued from another album and is not in the Focus playlist!
     `nextId` resolves to `null`, halting playback. The player loses its original position in the playlist.
  2. In [`src/stores/player-store.ts`](file:///C:/Users/shubh/Projects/auralis/src/stores/player-store.ts#L124-L141):
     `previous()` checks `if (s.progress > 3) { set({ seekRequest: 0, progress: 0 }); return; }`.
     If a song has played for more than 3 seconds, pressing Previous only seeks to 0:00. If audio continues to play or the user clicks again after 3 seconds, it will never traverse backwards in history.
- **Remediation:**
  Track a separate `contextIndex` in `player-store.ts` so that returning from manual queue items resumes the playlist at the correct bookmark.

---

### Sequence 12: Like/unlike a track repeatedly then reload
- **Severity:** `HIGH`
- **Status:** `CONFIRMED`
- **Observed Behavior:**
  1. On `/album/al1`, like the first track ("Low Water"). The heart icon fills red (`fill="var(--accent)"`, `aria-label="Unlike"`). `localStorage` correctly updates `likedTrackIds: ["al1-t1"]`.
  2. Perform a hard browser refresh on `/album/al1`.
  3. **Failure:** The heart icon on "Low Water" renders as **unliked** (`fill="none"`, `aria-label="Like"`), even though `localStorage` contains `"al1-t1"`.
  4. Navigate client-side to `/collection/tracks` (Liked Songs): "Low Water" appears and has `aria-label="Unlike"`.
  5. Navigate client-side back to `/album/al1`: The heart icon now correctly shows `aria-label="Unlike"`.
- **Code Reference & Root Cause:**
  In [`src/components/TrackRow.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/TrackRow.tsx#L35):
  ```tsx
  const isLiked = useLibraryStore((s) => s.isLiked(track.id));
  ```
  Next.js App Router renders the initial HTML on the server where `localStorage` does not exist (`likedTrackIds: []`).
  Notice how [`src/app/collection/tracks/page.tsx`](file:///C:/Users/shubh/Projects/auralis/src/app/collection/tracks/page.tsx#L12) solved this: it imported and called `useLibraryHydrated()`.
  However, [`src/components/TrackRow.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/TrackRow.tsx), [`src/components/AlbumView.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/AlbumView.tsx), and [`src/components/PlaylistView.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/PlaylistView.tsx) do NOT use `useLibraryHydrated()`.
  Because `isLiked` is a method that calls `get().likedTrackIds.includes(track.id)`, and `TrackRow` does not subscribe directly to `likedTrackIds` or re-render upon hydration, the component remains frozen in the server-rendered unliked state until a client-side route change or manual state change forces a re-render.
- **Remediation:**
  In `TrackRow.tsx`, subscribe directly to `useLibraryStore((s) => s.likedTrackIds)` or introduce `useLibraryHydrated()` in the root `AppShell` or entity views.

---

### Sequence 13: Create multiple local playlists, rename, delete, add/remove tracks, verify persistence
- **Severity:** `LOW`
- **Status:** `CONFIRMED`
- **Observed Behavior:**
  1. Created playlist 1 (`up-1789304056130`) and playlist 2 (`up-1789304055900`) via Sidebar "+".
  2. Renamed playlist 1 to "Adversarial Beats".
  3. Added tracks "Low Water" and "Ferry Line" via the Add Songs dialog.
  4. Removed "Low Water" from the playlist via TrackRow menu.
  5. Deleted playlist 2 via Delete dialog.
  6. Reloaded the browser and inspected `localStorage`: "Adversarial Beats" with track `["al1-t2"]` persisted accurately.
- **Code Reference & Root Cause:**
  [`src/stores/library-store.ts`](file:///C:/Users/shubh/Projects/auralis/src/stores/library-store.ts#L66-L105):
  Zustand's `persist` middleware properly synchronizes array mutations (`createPlaylist`, `renamePlaylist`, `deletePlaylist`, `addTrackToPlaylist`, `removeTrackFromPlaylist`) into `auralis-library`.

---

### Sequence 14: Search with rapidly changing queries and check for stale results
- **Severity:** `LOW`
- **Status:** `CONFIRMED`
- **Observed Behavior:**
  Typing "m" -> "mar" -> "nine" -> "coral" -> "anaya" with 50ms intervals cleanly discards earlier queries. After 250ms, results for "Anaya Reyes" display without stale race conditions.
  **Minor Defect:** If typing pauses for > 250ms (e.g. typing "Wire", waiting 300ms, then typing " & Bone"), both `"Wire"` and `"Wire & Bone"` are permanently committed to `searchHistory`.
- **Code Reference & Root Cause:**
  [`src/app/search/page.tsx`](file:///C:/Users/shubh/Projects/auralis/src/app/search/page.tsx#L20-L29):
  `useEffect` resets the 250ms timer on every keystroke (`clearTimeout(id)`). `searchAll` is a synchronous in-memory filter, precluding network race conditions.

---

### Sequence 15: Navigate away while a search is 'in flight'
- **Severity:** `LOW`
- **Status:** `CONFIRMED`
- **Observed Behavior:**
  Typing an in-flight query and immediately navigating away to `/` before 250ms unmounts the search page cleanly. No console errors, memory leaks, or unmounted state warnings occurred.
- **Code Reference & Root Cause:**
  [`src/app/search/page.tsx`](file:///C:/Users/shubh/Projects/auralis/src/app/search/page.tsx#L22):
  `return () => clearTimeout(id);` guarantees that unmounted timers are cleanly cleared.

---

### Sequence 16: Use browser Back/Forward across routes
- **Severity:** `LOW`
- **Status:** `CONFIRMED`
- **Observed Behavior:**
  Client-side navigation across `/`, `/search`, `/settings`, `/collection/tracks`, followed by TopBar Back and browser Back/Forward operates seamlessly with zero playback stutter. Audio continues streaming uninterrupted.
- **Code Reference & Root Cause:**
  Next.js App Router client routing preserves the root layout in [`src/components/AppShell.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/AppShell.tsx), keeping `PlayerEngine` mounted throughout route transitions.

---

### Sequence 17: Resize window while Now Playing or Queue is open
- **Severity:** `MEDIUM`
- **Status:** `CONFIRMED`
- **Observed Behavior:**
  - Now Playing: Resizing from 1280px to 500px transforms the docked 360px sidebar into a full-screen fixed modal sheet (`div.fixed.inset-0.z-40.md:hidden`), and resizing back cleanly restores the docked panel.
  - **Queue Panel Defect:** When Queue is open on desktop (`queueOpen: true, nowPlayingOpen: false`), resizing down to mobile completely **hides the Queue**. The docked aside receives `hidden`, and the mobile overlay fails to render because it only checks `open` (`nowPlayingOpen`). The user has no access to the queue on mobile.
- **Code Reference & Root Cause:**
  In [`src/components/NowPlayingPanel.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/NowPlayingPanel.tsx#L184):
  ```tsx
  {/* Mobile full-screen sheet */}
  {open && (
    <div className="fixed inset-0 z-40 flex flex-col bg-[var(--bg)] md:hidden">
  ```
  `open` corresponds to `nowPlayingOpen`. It does not evaluate `queueOpen`. On mobile, there is also no button in `MobileNav` or `PlayerBar` to trigger `nowPlayingOpen` directly with the Queue tab active.
- **Remediation:**
  Change `{open && ...}` to `{(open || queueOpen) && ...}` and initialize `mobileTab` to `"queue"` if `queueOpen` is true.

---

### Sequence 18: Press Space while focused inside search input
- **Severity:** `LOW`
- **Status:** `CONFIRMED`
- **Observed Behavior:**
  Typing "Nine Rivers" into the search input with Space key:
  - Input successfully receives `"Nine Rivers"`
  - Playback does **NOT** toggle (remains "Pause" / playing)
  - Blurring the input and pressing Space correctly toggles play/pause ("Play" / paused)
- **Code Reference & Root Cause:**
  In [`src/components/KeyboardShortcuts.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/KeyboardShortcuts.tsx#L24,L38):
  ```ts
  const target = e.target as HTMLElement;
  const typing = ["INPUT", "TEXTAREA"].includes(target.tagName) || target.isContentEditable;
  ...
  if (typing) return;
  ```
  Keyboard events originating from input elements are prevented from triggering transport shortcuts.

---

### Sequence 19: Press Escape to close open overlays
- **Severity:** `HIGH`
- **Status:** `CONFIRMED`
- **Observed Behavior:**
  Testing Escape across all application overlays:
  1. Keyboard Shortcuts Modal: **CLOSES** on Escape.
  2. Now Playing Panel: **CLOSES** on Escape.
  3. Queue Panel: **CLOSES** on Escape.
  4. TrackRow '...' Context Menu: **FAILS TO CLOSE** on Escape.
  5. Playlist "Add songs" Modal: **FAILS TO CLOSE** on Escape. Traps pointer events over the entire window!
  6. Playlist "Confirm delete" Modal: **FAILS TO CLOSE** on Escape.
- **Code Reference & Root Cause:**
  In [`src/components/KeyboardShortcuts.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/KeyboardShortcuts.tsx#L31-L36):
  ```ts
  if (e.key === "Escape") {
    const s = usePlayerStore.getState();
    s.setNowPlayingOpen(false);
    s.setQueueOpen(false);
    setHelpOpen(false);
    return;
  }
  ```
  Only `nowPlayingOpen`, `queueOpen`, and `helpOpen` are wired to Escape.
  Neither [`src/components/PlaylistView.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/PlaylistView.tsx#L145,L169) (`pickerOpen`, `confirmDelete`) nor [`src/components/TrackRow.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/TrackRow.tsx#L101) (`menuOpen`) attach any keydown listener for `"Escape"`. Modals with `role="dialog" aria-modal="true"` that cannot be dismissed via Escape violate WCAG 2.1 Success Criterion 2.1.2 (No Keyboard Trap).
- **Remediation:**
  Attach an `onKeyDown={(e) => e.key === "Escape" && close()}` listener to all dialog backdrops and popover menus.

---

### Sequence 20: Clear localStorage & reload with malformed/missing state
- **Severity:** `BLOCKER`
- **Status:** `CONFIRMED`
- **Observed Behavior:**
  1. `localStorage.clear()`: Reloading recovers cleanly with default empty collections.
  2. Syntactically invalid JSON string (`INVALID_JSON{{{`): Handled safely by Zustand persist parse fallback.
  3. **Fatal Crash on Schema Mismatch:**
     Setting `auralis-library` to a malformed payload where arrays are `null` or invalid types:
     ```json
     {
       "state": {
         "likedTrackIds": null,
         "userPlaylists": "broken_string",
         "recentlyPlayed": null,
         "searchHistory": null
       },
       "version": 0
     }
     ```
     **Result:** The entire application **crashes completely** on page load with an uncaught runtime exception:
     ```
     TypeError: Cannot read properties of null (reading 'includes')
     ```
     Next.js catches the error in its global error boundary and renders:
     ```
     This page couldn’t load
     Reload to try again, or go back.
     Reload   Back
     ```
     Clicking "Reload" simply reloads the corrupted `localStorage` from disk and crashes again. **The user is permanently locked out of the application.**
- **Code Reference & Root Cause:**
  In [`src/stores/library-store.ts`](file:///C:/Users/shubh/Projects/auralis/src/stores/library-store.ts#L48):
  ```ts
  isLiked: (trackId) => get().likedTrackIds.includes(trackId),
  ```
  And in [`src/components/Sidebar.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/Sidebar.tsx#L21):
  ```tsx
  const allPlaylists = [...userPlaylists, ...demoPlaylists];
  ```
  Zustand's `persist` middleware performs an unvalidated shallow merge of whatever JSON object is stored in `localStorage` directly into the store state. Because there is no schema validator (e.g. Zod) or defensive null-coalescing (`(s.likedTrackIds ?? []).includes(...)`, `Array.isArray(userPlaylists) ? userPlaylists : []`), any corrupted, partial, or legacy schema data crashes the rendering tree on initial load.
- **Remediation:**
  Add a validation/migration layer in `persist` options (`merge: (persistedState, currentState) => ...`) or add defensive defaults to all array methods in `library-store.ts`.

---

## 4. Supplementary Architectural Defects

During static source analysis and automated interaction tracing, the following additional defects were detected:

1. **Dead Code / Dummy Filter in Sidebar:**
   In [`src/components/Sidebar.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/Sidebar.tsx#L22-L23):
   ```tsx
   const allPlaylists = [...userPlaylists, ...demoPlaylists];
   const visible = filter === "all" ? allPlaylists : allPlaylists;
   ```
   Clicking the "Playlists" filter pill changes `filter` state to `"playlists"`, but both branches of the ternary return `allPlaylists`. The filter button is completely non-functional.

2. **PlayerBar Queue Toggle State Conflict:**
   In [`src/components/PlayerBar.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/PlayerBar.tsx#L145):
   `<button onClick={() => setQueueOpen(!queueOpen)} ...>`
   In [`src/components/NowPlayingPanel.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/NowPlayingPanel.tsx#L140):
   `const desktopTab: "playing" | "queue" = open ? "playing" : "queue";`
   If the user expanded Now Playing (`open = true`), clicking the Queue button in the player bar toggles `queueOpen`, but `desktopTab` remains locked on `"playing"` because `open` takes precedence. The user cannot switch to Queue from the player bar unless they first close Now Playing.

3. **Memory Leak in Audio Synthesis:**
   In [`src/lib/synth-audio.ts`](file:///C:/Users/shubh/Projects/auralis/src/lib/synth-audio.ts#L49,L80):
   ```ts
   const cache = new Map<string, Promise<string>>();
   ...
   return URL.createObjectURL(new Blob([wav], { type: "audio/wav" }));
   ```
   Each track synthesis creates an uncompressed WAV `ArrayBuffer` (~17.6MB for a 200s track) converted to a blob URL. These blob URLs are cached in a global `Map` and **never revoked** with `URL.revokeObjectURL`. Listening to multiple tracks continuously leaks tens of megabytes of heap memory in the browser process.

4. **HTML Specification Violation (Nested Buttons):**
   In [`src/components/PlayerBar.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/PlayerBar.tsx#L170-L222):
   The mobile mini-player is rendered as an outer `<button type="button" onClick={...}>`. Inside it are nested `<span role="button">` elements for Play/Pause and Next. Nesting interactive elements inside button tags violates the W3C HTML5 specification and causes erratic click propagation and accessibility tool failure on mobile browsers.
