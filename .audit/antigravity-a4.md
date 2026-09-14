# Auralis Release Audit Report: Antigravity A4

**Date**: 2026-09-15  
**Auditor**: Antigravity A4 (Independent Final Release Auditor)  
**Target Repository**: `/c/Users/shubh/Projects/auralis` (`master` branch, commit `8bd91ff`)  
**Target Baseline**: `https://auralis-rho.vercel.app` (Live Production Site)  
**Final Release Verdict**: **APPROVE WITH NOTES**

---

## 1. Executive Summary & Baseline Orientation

As an independent final release auditor, I have conducted an exhaustive, cold verification of the Auralis web application. No prior review or internal sign-off was taken on faith.

### 1.1 Live Production Baseline (`https://auralis-rho.vercel.app`)
* **Baseline Notice**: The live deployment at `https://auralis-rho.vercel.app` is verified to be running the **PREVIOUS** release (commit `83beb7b` / `f331473`), prior to the Phase 2 multi-agent audit and repair pass. It was examined strictly as a pre-fix baseline.
* **Baseline Verification Evidence**:
  - Live inspection of `https://auralis-rho.vercel.app` shows the sidebar `<div class="flex gap-2 px-2">` still rendering the non-functional `<button>All</button>` and `<button>Playlists</button>` filter pills (the defect cataloged as H7 in `.audit/consolidated.md`). In the source repository at commit `8bd91ff` (`src/components/Sidebar.tsx`), these non-functional pills have already been eliminated.
  - On the live baseline, the search view suffers from the truthy-zero bug (rendering `"0"` text), search matches only track/album titles (ignoring artist names), the TrackRow context menu does not dismiss on `Escape` or outside clicks, and enabling shuffle halts playback after the first track.
* **Audit Focus**: The remainder of this evaluation examines the actual current source tree at `C:\Users\shubh\Projects\auralis` (commit `8bd91ff`), validating whether the fixes to be deployed are complete, robust, type-safe, and free of regressions.

---

## 2. Independent Spot-Check of Prior Audit Claims

I independently audited several critical claims made in `.audit/consolidated.md` by directly inspecting the source files and tracking execution paths.

### 2.1 Shuffle / `contextCursorId` Fix (Claim B1 & H15)
* **File Under Review**: `src/stores/player-store.ts`
* **Prior Claim**: `shuffledQueue` excluded the current track, so `next()` could not locate it and halted playback. Furthermore, playing manually queued tracks caused `next()` to look up an off-context track in the playlist queue, returning index `-1` and killing playback.
* **Source Evidence & Verification**:
  1. **Cursor Separation**: Line 18 introduces `contextCursorId: string | null`, explicitly separating the listener's place in the original playlist/album context from `currentTrackId` (which can point to a manually queued detour).
  2. **Initial Seeding**: In `playContext` (lines 80–94):
     ```typescript
     shuffledQueue: isShuffled
       ? [trackId, ...shuffle(queueIds.filter((id) => id !== trackId))]
       : []
     ```
     `shuffledQueue` now explicitly places `trackId` at index `0` and shuffles the remaining items.
  3. **Toggling Shuffle Mid-Playback**: In `toggleShuffle` (lines 175–182):
     ```typescript
     toggleShuffle: () =>
       set((s) => ({
         shuffle: !s.shuffle,
         shuffledQueue:
           !s.shuffle && s.contextCursorId
             ? [s.contextCursorId, ...shuffle(s.contextQueue.filter((id) => id !== s.contextCursorId))]
             : [],
       }))
     ```
     If the user turns shuffle on mid-album, the currently playing track (`contextCursorId`) is immediately pinned to index `0` of `shuffledQueue`.
  4. **Progression Integrity**: In `next()` (lines 99–131):
     ```typescript
     const order = s.shuffle ? s.shuffledQueue : s.contextQueue;
     const idx = order.indexOf(s.contextCursorId ?? "");
     let nextId: string | null = null;
     if (idx >= 0 && idx < order.length - 1) {
       nextId = order[idx + 1];
     } else if (s.repeatMode === "context" && order.length > 0) {
       nextId = order[0];
     }
     ```
     Because `contextCursorId` is always at index `0` upon shuffle initiation, `idx` evaluates to `0`, and `order[idx + 1]` advances reliably to the second track. When manual queue tracks play, `contextCursorId` is preserved untouched; upon exhaustion of `manualQueue`, `next()` resumes from `contextCursorId` in the original playlist.
* **Finding**: **CONFIRMED FIXED**.

---

### 2.2 TrackRow Context Menu Escape & Outside-Click Fix (Claim H8)
* **Files Under Review**: `src/components/TrackRow.tsx` and `src/lib/use-dismiss.ts`
* **Prior Claim**: Context menus lacked outside-click or `Escape` dismissal, causing menus to stack indefinitely.
* **Source Evidence & Verification**:
  1. **Dismiss Hook Implementation** (`src/lib/use-dismiss.ts`, lines 6–22):
     ```typescript
     export function useDismiss(ref: RefObject<HTMLElement | null>, isOpen: boolean, onDismiss: () => void) {
       useEffect(() => {
         if (!isOpen) return;
         const onKeyDown = (e: KeyboardEvent) => {
           if (e.key === "Escape") onDismiss();
         };
         const onPointerDown = (e: PointerEvent) => {
           if (ref.current && !ref.current.contains(e.target as Node)) onDismiss();
         };
         document.addEventListener("keydown", onKeyDown);
         document.addEventListener("pointerdown", onPointerDown);
         return () => {
           document.removeEventListener("keydown", onKeyDown);
           document.removeEventListener("pointerdown", onPointerDown);
         };
       }, [isOpen, onDismiss, ref]);
     }
     ```
  2. **TrackRow Binding** (`src/components/TrackRow.tsx`, lines 32–35 & line 95):
     ```typescript
     const [menuOpen, setMenuOpen] = useState(false);
     const menuRef = useRef<HTMLDivElement>(null);
     const closeMenu = useCallback(() => setMenuOpen(false), []);
     useDismiss(menuRef, menuOpen, closeMenu);
     // ...
     <div ref={menuRef} className="relative flex items-center gap-3 justify-self-end">
     ```
     `menuRef` is affixed to the wrapping `div` that encompasses *both* the trigger button (`More options`) and the dropdown menu. This prevents outside-click handlers from firing when clicking the trigger to toggle the menu.
  3. **Event Propagation**: The dropdown menu contains `<div role="menu" onClick={(e) => e.stopPropagation()}` (line 111), preventing accidental row-click triggers when interacting with menu items.
  4. **Modals Adoption**: The same `useDismiss` hook is also cleanly applied to both the playlist deletion dialog (`deleteDialogRef`) and the song picker modal (`pickerDialogRef`) in `src/components/PlaylistView.tsx` (lines 32–37).
* **Finding**: **CONFIRMED FIXED**.

---

### 2.3 Stray-'0' Empty Search Rendering Fix (Claim H4)
* **File Under Review**: `src/app/search/page.tsx`
* **Prior Claim**: A truthy/falsy evaluation bug rendered a literal `"0"` character into the DOM when zero search results were found.
* **Source Evidence & Verification**:
  1. In commit `8bd91ff`, the evaluation in `src/app/search/page.tsx` was refactored:
     ```typescript
     // Lines 35-38:
     const results = debounced.trim() ? searchAll(debounced) : null;
     const hasResults = Boolean(
       results &&
         (results.tracks.length > 0 || results.albums.length > 0 || results.artists.length > 0 || results.playlists.length > 0)
     );
     ```
  2. Previously, `results.tracks.length || results.albums.length || ...` evaluated to the number `0`. In React JSX, `{results && hasResults && (...)}` evaluated to `0`, causing React to render a literal text node `"0"` adjacent to the empty results text.
  3. By wrapping the condition in `Boolean(...)` and using explicit `> 0` comparisons, `hasResults` is guaranteed to be a strict boolean. `{results && hasResults && (...)}` evaluates to `false`, emitting no DOM node.
  4. Verified by automated Playwright test `tests/search.spec.ts` (lines 7–16), which explicitly queries `page.locator("body").getByText(/^0$/, { exact: true })` and asserts `toHaveCount(0)`.
* **Finding**: **CONFIRMED FIXED**.

---

### 2.4 Spotify Mode Internal Consistency (Claim from .audit/consolidated.md)
* **File Under Review**: `src/app/settings/page.tsx`
* **Prior Claim**: The settings page previously contradicted itself by claiming Spotify Mode "activates automatically once environment variables are set" while simultaneously stating it was unimplemented.
* **Source Evidence & Verification**:
  1. Inspection of `src/app/settings/page.tsx` (lines 17–37) reveals complete clarity:
     ```tsx
     <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--text-muted)]">Spotify Mode</h2>
     <p className="text-sm font-medium text-[var(--text-primary)]">Not implemented in this release.</p>
     <p className="text-sm text-[var(--text-secondary)]">
       Demo Mode is currently the only functional playback mode. Spotify integration is architecturally reserved
       behind a <code className="rounded bg-[var(--surface)] px-1">MusicProvider</code> boundary
       (<code className="rounded bg-[var(--surface)] px-1">src/lib/spotify.ts</code>) for a future build, but no
       OAuth flow and no Web Playback SDK integration exist yet.
     </p>
     <p className="text-sm text-[var(--text-secondary)]">
       Setting <code className="rounded bg-[var(--surface)] px-1">SPOTIFY_CLIENT_ID</code>,{" "}
       <code className="rounded bg-[var(--surface)] px-1">SPOTIFY_CLIENT_SECRET</code>, and{" "}
       <code className="rounded bg-[var(--surface)] px-1">SPOTIFY_REDIRECT_URI</code> in the deployment environment
       does <span className="font-medium text-[var(--text-primary)]">not</span> activate anything by itself — it
       only flips the status below, which the app does not currently act on:
     </p>
     <p className="text-sm text-[var(--text-secondary)]">
       Environment variables detected:{" "}
       <span className={isSpotifyConfigured ? "font-medium text-[var(--accent)]" : "font-medium text-[var(--text-muted)]"}>
         {isSpotifyConfigured ? "yes" : "no"}
       </span>
     </p>
     ```
  2. The text is unambiguous, transparent, and accurately describes the presence of environment variables as a read-only detection flag that does not trigger unbuilt playback behaviors.
* **Finding**: **CONFIRMED FIXED AND CONSISTENT**.

---

## 3. Independent Assessment of New Utilities and Components

### 3.1 `src/lib/use-dismiss.ts`
* **Code Structure**:
  - Encapsulates keyboard (`keydown` -> `Escape`) and pointer (`pointerdown` -> outside target) listeners.
  - Event listener lifecycle is correct: listeners are added only when `isOpen` is `true` and cleanly detached on unmount or when `isOpen` flips to `false`.
  - Uses `PointerEvent` instead of separate `MouseEvent` and `TouchEvent`, ensuring unified handling across touchscreens, styluses, and mice.
* **Defensive Rigor**:
  - `ref.current && !ref.current.contains(e.target as Node)` correctly guards against clicks inside the popover.
  - Because consumers (`TrackRow.tsx`, `PlaylistView.tsx`) wrap `onDismiss` in `useCallback(..., [])`, the hook does not thrash event listeners across parent re-renders.
* **Verdict**: **Reasonable, idiomatic, and bug-free**.

---

### 3.2 `src/components/PlaybackErrorToast.tsx`
* **Code Structure**:
  ```tsx
  export function PlaybackErrorToast() {
    const error = usePlayerStore((s) => s.error);
    const setError = usePlayerStore((s) => s.setError);

    if (!error) return null;

    return (
      <div
        role="alert"
        className="fixed inset-x-4 z-50 mx-auto flex max-w-sm items-center gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)] px-4 py-3 text-sm shadow-xl bottom-[calc(var(--player-height-mobile)+var(--mobile-nav-height)+1rem)] md:bottom-[calc(var(--player-height)+1rem)]"
      >
        <p className="flex-1 text-[var(--text-primary)]">{error}</p>
        <button
          type="button"
          aria-label="Dismiss"
          onClick={() => setError(null)}
          className="-m-1 p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <X size={16} />
        </button>
      </div>
    );
  }
  ```
* **Accessibility**:
  - Employs `role="alert"` for ARIA live region announcement.
  - Close button features an explicit `aria-label="Dismiss"`.
* **Layout Awareness**:
  - Uses calculated offsets `bottom-[calc(var(--player-height-mobile)+var(--mobile-nav-height)+1rem)]` on mobile and `md:bottom-[calc(var(--player-height)+1rem)]` on desktop, ensuring the toast never occludes or is occluded by the transport bar or mobile navigation dock.
* **Behavior**:
  - Does not use an unprompted auto-dismiss timeout; errors stay visible until manually dismissed via the `X` button or cleared on the next track invocation (`usePlayerStore.playContext` clears `error: null`). For asynchronous playback failures (such as iOS Safari autoplay restrictions), this guarantees the user is informed rather than wondering why audio failed.
* **Verdict**: **Reasonable, robust, and bug-free**.

---

## 4. Mobile Transport Control Gap Investigation

### 4.1 Examination of `src/components/NowPlayingPanel.tsx`
* **Documented Claim**: A known limitation was recorded stating that mobile Now Playing has no seek bar, timestamps, shuffle, or volume controls.
* **Source Evidence**:
  1. In `src/components/NowPlayingPanel.tsx`, the mobile view is rendered as a full-screen sheet overlay (lines 192–218):
     ```tsx
     {(open || queueOpen) && (
       <div className="fixed inset-0 z-40 flex flex-col bg-[var(--bg)] md:hidden">
         <div className="flex items-center justify-between p-4 pt-[max(1rem,env(safe-area-inset-top))]">
           <button type="button" aria-label="Close now playing" onClick={close} className="text-[var(--text-primary)]">
             <ChevronDown size={26} />
           </button>
           ...
         </div>
         {desktopTab === "playing" ? <NowPlayingContent /> : <QueueList />}
       </div>
     )}
     ```
  2. Inside `NowPlayingContent()` (lines 79–137), the rendered controls are strictly:
     - Album art image
     - Track title and artist link
     - Heart (like) toggle button
     - Three transport buttons (lines 115–125):
       ```tsx
       <div className="mt-6 flex items-center justify-center gap-6">
         <button type="button" aria-label="Previous" onClick={previous}>...</button>
         <button type="button" aria-label={isPlaying ? "Pause" : "Play"} onClick={togglePlay}>...</button>
         <button type="button" aria-label="Next" onClick={next}>...</button>
       </div>
       ```
     - About the album card
  3. **Gap Confirmation**:
     - **No Seek / Scrubber**: There is no `<input type="range">` or progress bar.
     - **No Time Display**: Neither elapsed time nor remaining duration is displayed.
     - **No Shuffle Toggle**: The shuffle button exists only in `src/components/PlayerBar.tsx` (desktop only, hidden on mobile).
     - **No Repeat Toggle**: Cycle repeat exists only in `src/components/PlayerBar.tsx`.
     - **No Volume / Mute Slider**: Volume controls exist only in `src/components/PlayerBar.tsx`.
  4. Because the mobile Now Playing sheet covers the entire screen (`fixed inset-0 z-40`), the mini player underneath is completely obscured. Consequently, mobile users cannot seek, adjust volume, or toggle shuffle/repeat while in this view.
* **Finding**: **CONFIRMED STILL PRESENT**. The mobile transport control gap is an active reality of the current codebase. It is accurately documented as a known limitation in `README.md` and `.audit/consolidated.md`, and 9 mobile tests in Playwright are explicitly skipped with descriptive rationale rather than faking compliance.

---

## 5. Overall Code Quality & Verification Test Results

### 5.1 Static Verification & Type Safety
* **TypeScript Compilation**: `npx tsc --noEmit`
  - **Result**: `0` errors, `0` warnings. Clean pass.
* **Linting**: `npm run lint` (`eslint .`)
  - **Result**: `0` errors, `0` warnings. Clean pass.
* **Turbopack Production Build**: `npm run build` (`next build`)
  - **Result**: Successfully generated optimized production bundle in 2.5s across all 9 static and dynamic routes (`/`, `/_not-found`, `/album/[id]`, `/artist/[id]`, `/collection/tracks`, `/library`, `/playlist/[id]`, `/search`, `/settings`).

### 5.2 Automated End-to-End Suite Execution
The automated test suite was executed across both desktop and mobile project profiles using Playwright:
* **Command**: `npx playwright test`
* **Test Suite Metrics**:
  - **Total Tests**: 74
  - **Passed**: 65
  - **Skipped**: 9 (All 9 skips are documented, intentional skips on mobile emulation for controls absent from mobile transport)
  - **Failed**: 0
  - **Execution Time**: 19.7s
* **Verified Regression Tests**:
  - `tests/resilience.spec.ts`: Malformed/null `localStorage` state safely handled without throwing `TypeError`.
  - `tests/search.spec.ts`: Empty search results render cleanly without stray `"0"` character; artist search returns matching tracks and albums.
  - `tests/keyboard.spec.ts`: `Escape` closes context menu; Space key inside search input types spaces instead of toggling playback.
  - `tests/player.spec.ts`: Shuffle maintains track progression; mute/unmute from zero volume restores audible level.
  - `tests/queue.spec.ts`: Manually queued track plays next, and original playlist resumes seamlessly after.
  - `tests/likes-and-playlists.spec.ts`: CRUD and liked track states survive reload and hydration.

### 5.3 Memory & Resource Management
* **Audio Blob Eviction** (`src/lib/synth-audio.ts`, lines 58–64):
  - `releaseUnusedTracks(exceptKey)` actively revokes previously allocated Blob URLs using `URL.revokeObjectURL(url)` and purges them from the synthesis cache whenever the active track changes.
  - Failed audio syntheses are evicted from the cache to prevent permanently caching broken attempts.
* **Defensive Storage Merging** (`src/stores/library-store.ts`, lines 123–145):
  - The Zustand `persist` configuration enforces runtime validation on hydrated values (`asStringArray` and `isPlaylist`), preventing corrupt or schema-mismatched data in `localStorage` from crashing user sessions.

---

## 6. Audit Notes & Release Considerations

Prior to deploying this build to replace the current production baseline at `https://auralis-rho.vercel.app`, the release team should take note of the following:

1. **Production Deployment Discrepancy**: The live Vercel deployment remains on the pre-audit version. Deploying commit `8bd91ff` will immediately resolve multiple high-impact bugs (shuffle freeze, storage crashes, stray search characters, context menu stacking).
2. **Mobile Transport Usability**: While documented as a known limitation, users on mobile devices lack scrubber and shuffle/repeat access once the Now Playing sheet is opened. A future minor release should add a seek slider and transport controls to `NowPlayingContent`.
3. **WebKit / iOS Autoplay Workaround**: As documented in `PlayerEngine.tsx`, asynchronous Web Audio synthesis can occasionally cause `audio.play()` to fall outside the original tap's gesture window on WebKit. The newly added `PlaybackErrorToast` handles this gracefully by notifying the user to tap play, but true pre-synthesis remains the recommended long-term architectural solution.
4. **Accessible Menu Semantics**: Context menus now dismiss properly via `useDismiss`, but lack full WAI-ARIA roving-tabindex keyboard navigation (Arrow Up/Down). This remains a standard enhancement opportunity.

---

## 7. Final Verdict

All critical blockers and high-severity functional bugs have been verified as resolved in source code with zero regressions, complete type-safety, clean linting, and 65 passing automated tests. All deferred items are thoroughly documented in code, tests, and documentation.

# **Verdict: APPROVE WITH NOTES**
