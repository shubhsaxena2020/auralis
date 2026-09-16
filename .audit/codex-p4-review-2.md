# Independent adversarial review: Auralis Phase 4

## Verdict

One real defect was reproduced and fixed. The rest of the requested adversarial cases were independently exercised against a fresh production server and were not reproducible. The fix is limited to `normalizeSearchText` plus one regression test; no catalog entries were changed.

## Finding 1 — REPRODUCED AND FIXED

### ASCII approximation did not match the Cyrillic catalog title

Before the fix, a live browser probe against the production build produced:

```text
exact_unicode_count: 1
ascii_approximation_result_count: 0   # Bazovyi minimum
existing_ascii_result_count: 1         # Marlow
```

Root cause: `src/lib/demo-data.ts` removed combining marks and lowercased text, but did not transliterate Cyrillic characters. Therefore an ASCII approximation could never match `Базовый минимум`.

Fix: added a small Cyrillic-to-Latin transliteration map in `normalizeSearchText` at `src/lib/demo-data.ts:110-125`. Added `tests/catalog-reconstruction.spec.ts:53-58` to assert the required behavior.

Verification:

- The new regression test failed on both desktop and mobile before the production change: `2 failed`.
- After the change it passed on both projects: `2 passed`.
- The live post-fix probe returned `exact_unicode_count: 1`, `ascii_approximation_result_count: 1`, and `existing_ascii_result_count: 1`.

## Adversarial cases that did not produce findings

### 1. Generation-token and stale-callback races — COULD NOT REPRODUCE

Fresh browser probe rapidly alternated a demo `Focus` track and YouTube `Sunburn` four times, then rapidly issued next/previous eight times while loading. Both sequences ended with the intended `Sunburn` title, one YouTube iframe, and two visible `Pause` controls (desktop PlayerBar and Now Playing). No stale pause or wrong current track was observed. The inspected code also invalidates demo generations when switching to non-demo playback and invalidates YouTube generations before destroy.

### 2. Duplicate YouTube players — COULD NOT REPRODUCE

On desktop (1440px) and mobile (390px), repeated Now Playing close/open and viewport transitions yielded iframe counts `[1, 1, 1, 1]`; maximum observed count was `1`. The same behavior passed in the full suite’s desktop/mobile single-player test.

### 3. Seed-version migration — COULD NOT REPRODUCE

The corrected probe seeded localStorage once before the first app load, migrated version `0` to `1`, unliked `rt1`, then performed a genuine reload. Persisted state remained at versions `[1, 1]`, `rt1` stayed absent, and the UI showed `Like` after reload. Missing and malformed version fields produced no page errors and were defensively rewritten to numeric version `1`.

An initial probe appeared to reproduce a restoration, but that harness used `add_init_script` and rewrote the version-0 fixture on every reload. After removing that harness error, the issue disappeared; it is not a product finding.

### 4. Playlist CRUD edge cases — COULD NOT REPRODUCE

- Two same-task creates produced two distinct IDs and titles `My Playlist #1` and `My Playlist #2`.
- Deleting a currently playing playlist removed it, navigated to `/library`, and left the current `Low Water` track stable; no crash or silent transition was observed.
- Empty rename preserved `My Playlist #1` in both the heading and localStorage.
- The duplicate picker state is disabled after the first add and reports `Already in this playlist`; the full test passed.
- Native drag reorder persisted `["al1-t2", "al1-t1"]` in the full test.

### 5. YouTube volume/mute wiring — COULD NOT REPRODUCE

With a real YouTube iframe, instrumenting the official player’s command stream showed the actual commands after moving the slider: `setVolume(23)` then `unMute`; moving to zero emitted `setVolume(0)` then `mute`. The current track remained `Sunburn`. No volume/track-switch race was observed.

### 6. Unicode search regressions beyond Finding 1 — COULD NOT REPRODUCE

Exact `Базовый минимум` matched, the fixed ASCII approximation matched, and plain ASCII `Marlow` continued to match. No search page errors occurred.

### 7. Reference Liked Songs visibility and direct route — COULD NOT REPRODUCE

The text appeared zero times on `/`, `/library`, `/search`, `/collection/tracks`, and `/collection/songs`. Direct navigation to `/playlist/reference-liked-songs` redirected to `/collection/tracks`, where `Liked Songs` rendered successfully.

### 8. Unresolved `Get High` — COULD NOT REPRODUCE

The `Get High` row was present but disabled in All Songs, `/album/ral10`, and Search: `aria-disabled="true"`, `tabindex="-1"`. Its source remains unverified with an empty YouTube ID; no fabricated playable source was observed.

## Required verification commands

All commands were run from `C:\Users\shubh\Projects\auralis` after the fix.

### `npx tsc --noEmit`

```text
exit=0
(no output)
```

### `npm run lint`

```text
exit=0

> auralis@0.1.0 lint
> eslint
```

### `npm run build`

```text
exit=0
> auralis@0.1.0 build
> next build
✓ Compiled successfully in 708ms
✓ Finished TypeScript
✓ Generating static pages using 13 workers (9/9)
Route (app)
├ ○ /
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

### `npx playwright test`

```text
Running 96 tests using 7 workers
10 skipped
86 passed (15.1s)
exit=0
```

The run included both desktop and mobile projects. Node emitted only the existing `NO_COLOR`/`FORCE_COLOR` warnings from the test runner; no test failures occurred.
