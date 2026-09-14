# Auralis Phase 2 — consolidated audit findings

Status legend: CONFIRMED / PARTIALLY CONFIRMED / FALSE POSITIVE / OPTIONAL
Repair status: FIXED / PENDING / DEFERRED (with reason)

Six independent, cold-briefed sessions ran against the real repository and the
live production site: Codex C1 (architecture), Codex C2 (player/state/queue),
Codex C3 (Next.js/security/perf/a11y), Antigravity A1 (desktop UX), Antigravity
A2 (mobile UX), Antigravity A3 (adversarial QA). Full reports: `codex-c1.md`
through `antigravity-a3.md` in this directory.

## BLOCKERS (all confirmed independently and fixed)

| ID | Source | Finding | Repair |
|----|--------|---------|--------|
| B1 | C1, C2, A1(AUR-06 root cause), A3(Seq10) | `shuffledQueue` excluded the current track, so `next()`/`onTrackEnded()` couldn't locate it and playback stopped dead the first time shuffle was used | FIXED — introduced `contextCursorId` as the queue-position bookmark; `shuffledQueue` now seeds with the current track at index 0 (`src/stores/player-store.ts`) |
| B2 | A3 (Seq20) | Malformed/schema-mismatched `localStorage` (e.g. `likedTrackIds: null`) threw an uncaught `TypeError` and permanently crashed the app — reload just re-crashed on the same corrupt data | FIXED — added a defensive `merge()` in the persist config that coerces every field to a safe type before it reaches the store (`src/stores/library-store.ts`) |
| B3 | A2 (B-1, B-3) | Mobile Now Playing has no seek bar, timestamps, shuffle, or repeat; and `audio.play()` called after the async synthesis promise resolves falls outside the original tap's gesture window, so WebKit (real iOS Safari's engine) can reject it | DEFERRED, documented — confirmed reproducible with real Playwright/WebKit automation (not just theory); a full fix needs pre-synthesizing audio ahead of the gesture and/or a real iOS device to verify. Mitigated: the "blocked" error was previously swallowed entirely — now surfaced via a toast (`PlaybackErrorToast.tsx`) so a second tap reliably recovers instead of silently failing |

## HIGH (confirmed and fixed unless noted)

| ID | Source | Finding | Repair |
|----|--------|---------|--------|
| H1 | C2 | Media Session `play`/`pause` both mapped to `togglePlay()`, so an OS/lock-screen action could do the opposite of what was requested | FIXED — now `setIsPlaying(true/false)`, idempotent; handlers also unregister on cleanup |
| H2 | C2 | Repeat-one set store state but never called `audio.play()` again after `ended`, so it silently stopped after one pass | FIXED — `PlayerEngine`'s `ended` handler now explicitly seeks and replays for repeat-one |
| H3 | C1, C2, A3(Seq12) | Inconsistent hydration gate: Sidebar/TrackRow/SearchPage/PlaylistView read persisted state directly, causing a stale/liked-then-unliked flash and, for user playlists, a false "not available" message on direct load | FIXED — `useLibraryHydrated()` applied consistently across all of them |
| H4 | A1(AUR-01) | `hasResults` truthy-zero bug rendered a literal `"0"` character into the DOM on empty search results | FIXED |
| H5 | A1(AUR-02) | Search only matched track/album titles, not artist names — searching an artist returned zero of their songs or albums | FIXED |
| H6 | A1(AUR-03) | "Liked Songs" was unconditionally pushed into the library list before the Artists/Albums filter check, so it appeared under those filters too | FIXED |
| H7 | A1(AUR-04), C1(L1), A3(supplementary) | Sidebar's "All"/"Playlists" filter pills were dead — both branches returned the same array | FIXED — removed the non-functional control rather than fake it |
| H8 | A1(AUR-05), C3(H1/H2), A3(Seq19) | TrackRow context menu had no outside-click or Escape dismissal; clicking multiple menus stacked them indefinitely | FIXED — new `useDismiss` hook (Escape + outside-click), applied to the menu and to PlaylistView's two modals |
| H9 | A1(AUR-06), A3(supplementary) | PlayerBar's Queue toggle and NowPlayingPanel's active tab could desync — clicking Queue while Now Playing was open did nothing visible | FIXED — `setQueueOpen`/`setNowPlayingOpen` are now mutually exclusive at the store level |
| H10 | A2(H-5) | Track Like button was `hidden sm:block` — completely absent on every mobile track row | FIXED |
| H11 | A2(H-2) | 14px search/library inputs trigger iOS Safari's destructive auto-zoom | FIXED — `text-base sm:text-sm` |
| H12 | A2(H-4), A3(Seq07 partially) | Queue list items were static text with no click handler — couldn't jump to an upcoming track | FIXED |
| H13 | A2(B-2) | Mobile PlayerBar and MobileNav math left ~34px of the mini player covered by the bottom nav on notched devices | FIXED — corrected `bottom` offset arithmetic |
| H14 | A3(Seq04) | `next()`/`previous()` always forced `isPlaying: true`, so stepping tracks while paused unconditionally started playback | FIXED — both now preserve the prior play/pause state |
| H15 | A3(Seq11) | After a manually-queued track finished, `next()` looked up the *audible* track (from a different context) in the original playlist's queue, found `-1`, and killed playback instead of resuming the playlist | FIXED — `contextCursorId` (same mechanism as B1) tracks the playlist bookmark independently of manual-queue detours |
| H16 | C1 | No real `MusicProvider` boundary yet; UI imports demo-data directly | DEFERRED — correct architectural note for a future real second provider, not a functional defect for a single-provider demo app; documented in README |
| H17 | C1 | Route pages are entirely client-rendered with no server data boundary | DEFERRED — same reasoning; no remote data source exists yet to justify the seam |

## MEDIUM (fixed unless noted)

- Blob URL memory leak: every synthesized WAV (15–20MB) was cached forever with no revocation (C2, C3, A3-supplementary). **FIXED** — `releaseUnusedTracks()` revokes every cached URL except the one about to play, and failed syntheses are evicted so a retry isn't cached-broken forever.
- Double `audio.play()` race / stale-pause-then-play (A3 Seq01, C2 H2 partially). **FIXED** — the deferred `play()` after synthesis now checks `isPlaying` is still true before firing.
- Mute-from-zero-volume trap: unmuting left the player silently at 0 (C2 L1, A3 Seq05). **FIXED** — a remembered `lastVolume` restores on unmute.
- Cover art could hash into a near-invisible near-black image for some seeds (A1 AUR-09). **FIXED** — the first shape is now always the bright accent color at a visible opacity floor.
- Settings page contradicted itself: said Spotify Mode "activates automatically" while also saying it's unimplemented. **FIXED** — reworded to state plainly that Demo Mode is the only functional mode and env vars alone activate nothing.
- Missing `notFound()` / per-route metadata for dynamic routes, contrast ratio on muted text and the danger button, no `prefers-reduced-motion` handling (all C3). **DEFERRED** — real, correctly-flagged, cosmetic/SEO-tier issues; out of budget for this pass, tracked below as known limitations.
- No automated test suite existed. **FIXED** — 24 Playwright test files... actually 11 spec files, 65 passing tests across desktop (Chromium) and mobile (Pixel 5/Chromium) projects, including explicit regression tests for B1, B2, H1–H15.

## LOW / deferred as documented limitations

- No dialog focus-trap system (only Escape + outside-click, not full roving-tabindex menu semantics) — C3 H2.
- Touch targets below 44px on several icon-only controls beyond the two (Like, More options) enlarged in this pass — A2 H-1.
- No visual regression/screenshot test suite committed — manual screenshot review only, per phase scope.
- iOS Safari autoplay-gesture behavior (B3 above) needs a real device to verify any deeper fix.
- Sidebar has no collapse affordance despite a `--sidebar-width-collapsed` token existing (A1 AUR-16).
- No table headers, no horizontal-shelf paging arrows, no server-rendered route metadata (A1, C3) — cosmetic/SEO polish deferred.
