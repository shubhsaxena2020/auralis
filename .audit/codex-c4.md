# Codex C4 Final Release Review

## Scope and evidence

This is an independent read-only release review of `8bd91ff` against the
post-scaffold history beginning at `88469ac`. The history contains the initial
scaffold, the Auralis build, the greeting hydration fix, and the Phase 2 audit
and repair pass. I read `.audit/consolidated.md` and verified its key claims
against the current source rather than treating the prior audit as evidence.

Fresh commands run from the repository root:

- `npx tsc --noEmit` — exit 0, no output.
- `npx eslint .` — exit 0, no output.
- `npm run build` — exit 0; Next.js 16.3.5 compiled, type-checked, and
  generated all listed routes.
- `npx playwright test` — exit 0; 65 passed, 9 skipped across desktop
  Chromium and mobile Pixel 5/Chromium projects.

The working tree was clean at the start. At the final check an unrelated
untracked `.audit/antigravity-a4.md` was present; this review did not create,
edit, or remove it.

## Verified prior repairs

1. `src/stores/player-store.ts:80-88` and `:175-181` now seed
   `shuffledQueue` with the current/context cursor track followed by shuffled
   remaining tracks. The current track is therefore present, and the previous
   shuffle `indexOf` failure is repaired.
2. `src/stores/library-store.ts:123-143` uses `Array.isArray` and string
   filtering for scalar persisted fields, and defaults null/non-array values to
   safe empty arrays. The supplied malformed-state Playwright regression passed
   without page errors.
3. `src/lib/use-dismiss.ts:6-21` registers both document-level Escape and
   outside `pointerdown` handlers and removes both on cleanup. `TrackRow` wires
   it at `src/components/TrackRow.tsx:31-35`. The checked-in Escape regression
   passed; the outside-click behavior is also present in the implementation.

## Blocking findings

### 1. Repeat-context fails to replay a one-track context

`src/stores/player-store.ts:112-119` wraps repeat-context playback by selecting
`order[0]`. When the context contains one track, that is the same
`currentTrackId`, so React's `currentTrackId` effect does not run again.
`PlayerEngine` only directly restarts the element for repeat-one at
`src/components/PlayerEngine.tsx:29-43`; repeat-context goes through
`onTrackEnded()` and `next()` and leaves the ended audio element paused.

I reproduced this through the production server with a one-track search
context (`Ferry Line`): after selecting Repeat = context, dispatching the
track's `ended` event left `paused: true` and the intercepted `audio.play()`
call count unchanged (`2` before and `2` after). Repeat-one did issue a replay
call in the corresponding check.

The suite does not catch this. `tests/player.spec.ts:64-75` only cycles the
repeat button's accessible label; it never exercises an `ended` event or a
single-track context.

### 2. Persisted playlist validation still permits a crash-inducing partial schema

The requested null/non-array coercion is fixed, but the merge predicate at
`src/stores/library-store.ts:127-131` accepts any object with a string `id` and
an array `trackIds`; it does not validate `title`, `description`, or
`coverSeed`. `src/app/library/page.tsx:25-26` carries `p.coverSeed` into
`coverDataUri`, whose `hash()` dereferences `seed.length` at
`src/lib/cover.ts:4-9`.

I independently seeded localStorage with an incomplete playlist object
`{ id: "up-bad", trackIds: [], editable: true }` and loaded `/library`. The
page emitted `TypeError: Cannot read properties of undefined (reading
'length')` and rendered Next's error screen. This means the current claim that
persisted fields are defensively coerced is incomplete: a stale or partially
written playlist can still lock the user out until storage is cleared.
The current resilience test (`tests/resilience.spec.ts:3-29`) covers null and
string top-level fields, but not malformed playlist records.

## Major findings

### 3. Async track replacement still has a stale `audio.play()` race

The current-track effect starts asynchronous synthesis at
`src/components/PlayerEngine.tsx:53-80`, while the separate play-state effect
calls `audio.play()` immediately on any `currentTrackId` change at
`src/components/PlayerEngine.tsx:97-108`. That call can target an old or
empty source before the new URL is assigned. Its rejection handler
unconditionally calls `setIsPlaying(false)` at `:100-104`, with no request or
track identity check. The later synthesis callback only checks the global
`isPlaying` flag at `:67-74`; it does not prove that the play attempt belongs
to the current track.

A stale rejection can therefore pause a newer track, especially on the strict
autoplay path already documented in the README. The repair added a useful
pause-before-synthesis guard, but it did not establish a generation token or
cancel/ignore stale media operations. The Chromium suite does not force this
rejection path.

### 4. Core mobile and row controls use invalid nested interactive semantics

`TrackRow` is a `div role="button"` containing native buttons and links
(`src/components/TrackRow.tsx:49-60,83-107`). `MediaCard` puts a native Play
button inside a `Link` (`src/components/MediaCard.tsx:19-40`). The mobile
mini-player is a native outer button containing two `span role="button"`
controls (`src/components/PlayerBar.tsx:170-221`). These structures create
confusing focus/activation behavior for keyboard and assistive-technology
users even though role-based Playwright locators pass.

The global shortcut handler also intercepts Space and arrow keys for any
focused element other than an input, textarea, or contenteditable
(`src/components/KeyboardShortcuts.tsx:21-50`). It can therefore compete with
native button/link activation and range-slider keyboard behavior. The current
keyboard tests only prove the search-input exception and do not cover focused
buttons, menus, or sliders.

## Non-blocking notes

- `src/app/library/page.tsx:13-41` still consumes persisted arrays without
  `useLibraryHydrated`, unlike the repaired Sidebar, TrackRow, SearchPage, and
  PlaylistView paths. Direct library loads can show the server/default empty
  state before localStorage content appears; the hydration contract remains
  inconsistent.
- Dynamic entity routes intentionally render friendly in-page fallbacks rather
  than `notFound()`, so unknown `/album`, `/artist`, and `/playlist` IDs return
  200. They also share the root title instead of route-specific metadata. This
  is documented in the repository and is SEO/HTTP polish rather than a current
  data-security issue.
- The mobile project intentionally skips the desktop-only shuffle, repeat,
  volume, seek, and previous controls. This is honestly documented, but it
  means the green 65-test result is not mobile transport coverage.
- The shuffle regression test checks that Pause remains visible after Next,
  not that the track identity changes (`tests/player.spec.ts:51-62`). The
  manual-queue regression similarly checks continued playing state rather than
  the resumed track identity (`tests/queue.spec.ts:38-45`). These are useful
  smoke checks but can produce false-positive coverage for a state machine.
- In non-CI runs, `playwright.config.ts:20-25` allows reuse of an existing
  server. A stale process can therefore make a green local run test an older
  build unless the server is controlled explicitly.
- No XSS sinks, client-exposed Spotify secret, or unsafe dynamic HTML were
  found in the reviewed source. Browser listeners used by the repaired dismiss
  hook, keyboard handler, and PlayerEngine are cleaned up; synthesized URLs
  are now revoked when tracks become unused in
  `src/lib/synth-audio.ts:55-63`.

## Release decision

The compiler, linter, production build, and broad browser smoke suite are
healthy, and the three specifically requested repair claims are substantially
present. However, a core repeat mode still stops silently for a valid one-track
context, malformed persisted playlist data can still crash the application,
and the player/accessibility gaps leave important behavior insufficiently
verified. These are production-relevant correctness and recovery failures.

REJECT
