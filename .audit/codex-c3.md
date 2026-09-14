# Auralis Next.js correctness, security, performance, and accessibility audit

Audit date: 2026-09-13  
Target: `C:\Users\shubh\Projects\auralis` and `https://auralis-rho.vercel.app`  
Scope: Next.js 16 App Router, TypeScript, browser API boundaries, security, performance, and accessibility.

Evidence collected: full source inspection; local `npm run lint -- --no-cache`; `npx tsc --noEmit --incremental false`; `npm audit --omit=dev`; `npm outdated --json`; deployed-route smoke tests; deployed playback test; accessibility/DOM snapshots; HTTP status checks for valid and invalid dynamic routes. No source files were changed by this audit. During final verification, concurrent/uncommitted changes were present in `Sidebar.tsx`, `TrackRow.tsx`, and `player-store.ts`; they were inspected but not reverted or modified.

## BLOCKERS

None confirmed. I found no confirmed secret exposure, XSS sink, unguarded server-side browser API access, or dependency vulnerability in the installed dependency tree. `npm audit --omit=dev` reported zero vulnerabilities.

## HIGH

### H1. Nested interactive controls produce invalid and confusing accessibility semantics — CONFIRMED

`src/components/TrackRow.tsx:44-55` makes the whole row a `div` with `role="button"`, while the same row contains native Like and More options buttons at `:78-102` and menu buttons/links at `:109-159`. `src/components/MediaCard.tsx:19-50` puts a Play button at `:33-43` inside a `Link`. `src/components/PlayerBar.tsx:170-222` puts two `span role="button"` controls inside an outer native mobile button.

The deployed accessibility snapshot confirms the practical result: each track row is announced as a button containing nested buttons. The row and card interactions also use different keyboard behavior from native controls; the custom `role="button"` handlers only recognize Enter (`TrackRow.tsx:51-55`, `PlayerBar.tsx:194-217`).

Impact: screen readers receive invalid nested-interactive relationships, focus order is confusing, and Space activation is not consistently available.

### H2. Modal and menu focus management is incomplete — CONFIRMED

The playlist delete/add-songs dialogs are marked `role="dialog" aria-modal="true"` but do not trap focus, return focus to the opener, or close on Escape (`src/components/PlaylistView.tsx:144-205`). The keyboard-shortcuts dialog has the same issue (`src/components/KeyboardShortcuts.tsx:60-79`). The TrackRow context menu has `role="menu"`, but the More options trigger has no `aria-expanded`/`aria-controls`, and there is no focus transfer, roving/arrow-key behavior, outside-click close, or Escape close (`src/components/TrackRow.tsx:92-162`).

`KeyboardShortcuts` Escape handling only closes the player panels and help overlay (`src/components/KeyboardShortcuts.tsx:31-36`); it does not close PlaylistView dialogs or TrackRow menus. A keyboard user can therefore tab into or behind an open modal and can be left in a menu after its trigger is no longer the active context.

### H3. The global Space shortcut conflicts with native keyboard activation — CONFIRMED

`src/components/KeyboardShortcuts.tsx:23-25` treats only `INPUT`, `TEXTAREA`, and contenteditable elements as typing targets. At `:38-44`, Space is then globally handled with `preventDefault()` and `togglePlay()`. Focused buttons, links, menu items, and custom controls are not excluded. This can prevent the browser's normal Space-to-click behavior for a focused native button and makes the global shortcut take precedence over the control the user is operating.

The same global listener handles ArrowLeft/ArrowRight without excluding range inputs (`:44-47`), so focused seek/volume sliders can receive both the browser's native range-key behavior and the player seek command.

### H4. Synthesized audio Blob URLs are retained for the lifetime of the page — CONFIRMED

`src/lib/synth-audio.ts:49-54` caches every generation promise permanently. The generated object URL is created at `:78-80`, but is never revoked and the cache entry is never evicted (`:81-84`). The catalog contains 42 tracks (`src/lib/demo-data.ts:52-56`), each rendered as stereo 16-bit WAV at 22,050 Hz for roughly 175–226 seconds. That is approximately 15–20 MB per generated WAV before browser overhead; playing the catalog can retain hundreds of megabytes.

Impact: long-lived tabs and users who sample many tracks can accumulate substantial Blob/audio memory. This is a confirmed lifetime leak; the exact memory pressure and browser behavior are device-dependent.

## MEDIUM

### M1. Unknown dynamic IDs return HTTP 200 instead of a 404 — CONFIRMED

The route pages pass arbitrary params directly to client views (`src/app/album/[id]/page.tsx:3-6`, `src/app/artist/[id]/page.tsx:3-6`, `src/app/playlist/[id]/page.tsx:3-6`). The views render a friendly fallback when lookup fails (`src/components/AlbumView.tsx:19-20`, `src/components/ArtistView.tsx:17-18`, `src/components/PlaylistView.tsx:37-39`), but never call `notFound()`.

Live checks confirmed `200` for `/album/not-a-real-id`, `/artist/not-a-real-id`, and `/playlist/not-a-real-id`. This weakens HTTP semantics, monitoring, and SEO for broken links. The params are not an injection path: they are only used as IDs for catalog lookups and are not inserted into HTML or CSS except after trusted catalog data is selected.

### M2. Dynamic pages have no route-specific document metadata — CONFIRMED

`src/app/layout.tsx:16-18` defines one fixed title, and the dynamic route pages have no `generateMetadata`. Live checks showed the same `Auralis — Stream your sound` document title for album, artist, playlist, settings, and search routes. Next's route announcer can fall back to the first heading, but unique titles are still needed for browser history, bookmarks, SEO, and assistive technology context.

### M3. Audio WAV conversion is synchronous on the main thread — CONFIRMED mechanism; runtime severity is device-dependent

`src/lib/synth-audio.ts:16-46` walks every rendered frame and channel and writes a large `ArrayBuffer`. Although `OfflineAudioContext.startRendering()` is awaited asynchronously (`:78`), the Float32-to-PCM conversion and Blob construction (`:79-80`) run synchronously in the calling context after rendering completes. A 3–4 minute stereo buffer is millions of sample writes and can produce a visible interaction stall on slower devices.

### M4. Synth generation failures are not handled at the promise boundary — CONFIRMED

`src/components/PlayerEngine.tsx:60-69` calls `synthTrackUrl(...).then(...)` without a rejection handler. If OfflineAudioContext creation/rendering or WAV conversion fails, the UI has no controlled error transition and the promise rejection is unhandled. The later `audio.play()` rejection is handled (`:65-68`), but that does not cover synthesis failure. The failure path is a runtime possibility rather than something reproduced in the smoke test.

### M5. The client boundary includes shared catalog/UI code on broad surfaces — CONFIRMED structural concern

`src/components/AppShell.tsx:1-10` is a client entry point importing the sidebar, player controls, player engine, now-playing panel, and shortcuts. `src/app/page.tsx:1-9` makes the complete home page client-side and imports the demo catalog. `src/components/Sidebar.tsx:1-9,23` imports demo playlist data, which causes the shared catalog module to participate in the client graph. Next's client-boundary rule means imports under these entry points are shipped to the browser.

The current fictional catalog is small, so this is not a present-day payload blocker. It is a scaling risk: adding a larger catalog or richer server data to `demo-data.ts` would put more data in globally loaded client code. Static entity markup and interactive play controls can be split into server-rendered content plus small client islands.

### M6. Small muted text and the destructive button do not meet normal-text contrast — CONFIRMED

From `src/app/globals.css:8-14`, `--text-muted` is `#6b6d70` and `--danger` is `#ef5350`. Calculated contrast is approximately 3.22–3.77:1 for muted text on the app surfaces, below the 4.5:1 WCAG AA threshold for normal text. It is used at small sizes in places such as `src/components/MobileNav.tsx:27-33` and the queue empty state. White text on the red delete button (`src/components/PlaylistView.tsx:162-170`) is approximately 3.49:1 and also fails normal-text AA. Secondary text is strong enough on these surfaces.

### M7. Reduced-motion preference is not honored — CONFIRMED

`src/app/globals.css:71-83` defines a 200 ms fade animation, and several components use transitions, but there is no `@media (prefers-reduced-motion: reduce)` override. Users who request reduced motion still receive the animation/transition behavior.

## LOW

### L1. Procedural cover SVGs are regenerated during frequent PlayerBar renders — CONFIRMED inefficiency

`src/lib/cover.ts:22-43` hashes the seed, creates several SVG shapes, and runs `encodeURIComponent` on every call. `src/components/PlayerBar.tsx:56-71` calls `coverDataUri` during render, and PlayerBar subscribes to progress (`:34-37`), which is updated on every audio `timeupdate` by `src/components/PlayerEngine.tsx:28-34`. The work is small for the current 3–5-shape SVGs and is not a blocker, but memoizing by seed/size would remove unnecessary string allocation from the progress path.

### L2. Media Session metadata artwork relies on SVG data URIs — CONFIRMED compatibility risk, not a security issue

`src/components/PlayerEngine.tsx:56-64` supplies `image/svg+xml` data-URI artwork to `MediaMetadata`. The app's normal `<Image>` rendering works in the deployed smoke test, but some OS/browser Media Session implementations accept only raster artwork or handle SVG data URIs inconsistently. A raster fallback would improve portability; this was not reproducibly broken in the audit.

### L3. Persisted localStorage state has no runtime schema validation — CONFIRMED; local-only impact

`src/stores/library-store.ts:32-119` uses Zustand `persist` with a TypeScript type but does not validate the JSON read from localStorage. A manually corrupted or stale `auralis-library` value can make playlist fields non-arrays or otherwise crash render paths such as `src/components/PlaylistView.tsx:29-42`. This is not a server trust-boundary issue in the current local-only demo, but validation/migration becomes important before syncing library data to an account.

## GOOD DECISIONS

- The root layout remains a Server Component and owns metadata (`src/app/layout.tsx:1-4,16-37`). The dynamic route wrappers also remain server-side and correctly await the Next.js 16 `params` promise (`src/app/album/[id]/page.tsx:3-5` and equivalents).
- The client shell passes `{children}` through a client component rather than importing route pages into the client graph (`src/components/AppShell.tsx:12-28`). This preserves the useful Server Component composition pattern.
- Browser-only work is placed in effects or event-driven functions: `new Audio()` is created in `PlayerEngine`'s effect (`src/components/PlayerEngine.tsx:25-37`), Media Session access is inside effects (`:56-65`, `:98-108`), keyboard access is inside an effect (`src/components/KeyboardShortcuts.tsx:21-56`), and `OfflineAudioContext` is constructed only when playback is requested (`src/lib/synth-audio.ts:51-58`). No top-level `window`, `navigator`, `Audio`, or `OfflineAudioContext` access was found.
- The local-library hydration gate is deliberate (`src/lib/use-library-hydrated.ts:3-10`) and prevents recently played/liked content from being rendered from persisted state during the server/first-client-render boundary.
- No `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function` usage was found. React-rendered titles, bios, playlist names, and route-derived lookup results are escaped. `cover.ts` uses fixed palettes and generated numeric geometry, so its SVG string is not built from an untrusted URL or arbitrary SVG input.
- Environment handling is appropriately server-oriented: `src/lib/spotify.ts:4-6` reads non-`NEXT_PUBLIC_` variables, and it is imported by the server settings page. `.gitignore:33-34` ignores `.env*`; no secret logging or committed `.env` file was found. The optional Spotify integration is not actually wired, so no client OAuth secret path exists today.
- Icon-only controls generally have accessible names, and ranges are native inputs with labels and value text (`src/components/PlayerBar.tsx:124-135,153-162`). Mobile navigation supplies `aria-current` (`src/components/MobileNav.tsx:24-33`), and global focus-visible styling is present (`src/app/globals.css:57-60`).
- Progress updates are narrowly subscribed. `PlayerEngine` calls `setProgress` on `timeupdate` (`src/components/PlayerEngine.tsx:28`), but `PlayerBar` is the component selecting `progress` (`src/components/PlayerBar.tsx:34-37`); the home page and Now Playing content do not subscribe to progress. I found no evidence that every timeupdate forces unrelated catalog components to re-render. The remaining cost is the PlayerBar's own render and cover-string regeneration.
- The current uncommitted working tree contains explicit repeat-one restart handling and idempotent Media Session actions with cleanup (`src/components/PlayerEngine.tsx:29-42,112-131`). Those repairs appeared concurrently during the audit and were not part of the deployed-route smoke-test evidence; deploy and re-test them before treating the live site as fixed.
- Live smoke checks loaded the home, album, artist, playlist, settings, and search routes with no captured warning/error console entries. Starting playback from the Home “Play Focus” control advanced the deployed seek value to 1 second and showed Pause state.

## RECOMMENDED REPAIRS

1. Remove nested interactive elements. Make TrackRow a non-interactive layout with a dedicated native play button and sibling controls; make MediaCard a wrapper with a sibling play button rather than a button inside Link; make the mobile mini-player a non-interactive container with separate native buttons. This resolves H1 and improves Space/Enter behavior.
2. Add a small shared Dialog and Menu primitive: label dialogs with `aria-labelledby`, move focus to the first meaningful control, trap Tab/Shift+Tab, close on Escape, restore focus to the opener, and support outside-click behavior where appropriate. Add `aria-expanded` and `aria-controls` to menu triggers and implement menu keyboard navigation. This resolves H2.
3. Scope global shortcuts to the document active element. Ignore `button`, `a`, `input`, `textarea`, `select`, `[role="button"]`, `[role="menuitem"]`, and contenteditable elements; skip already-prevented events; do not intercept arrows while a range input is focused. This resolves H3.
4. Replace the unbounded audio cache with a bounded cache and a disposal policy. Revoke evicted object URLs with `URL.revokeObjectURL`, stop retaining completed promises forever, and clear the active source on teardown. Consider generating shorter demo clips or caching a compact source representation rather than multi-minute stereo WAVs. This resolves H4.
5. Make playback state follow the media element: catch synthesis failures, pause/cancel the previous source during track replacement, and set `isPlaying` from successful play/pause outcomes. The current working-tree repeat-one and Media Session repairs should be deployed and re-tested. This resolves M3–M4 and closes the deployment gap noted above.
6. Split server/static catalog rendering from client interaction islands. Keep the home/entity content and catalog lookup server-rendered where possible, and lazy-load the now-playing panel/player-only code. Keep shared client imports limited to the small data needed by each surface. This reduces the scaling risk in M7.
7. Validate dynamic IDs in the server route pages and call `notFound()` for missing entities; add `generateMetadata` for album, artist, and playlist titles. This resolves M1–M2.
8. Raise `--text-muted` to a normal-text-safe color on all used surfaces, change the delete button foreground/background pair to at least 4.5:1, and verify the final generated styles with axe or a contrast checker. This resolves M6.
9. Add a reduced-motion override that disables or shortens nonessential animations/transitions under `prefers-reduced-motion: reduce`. This resolves M7.
10. Memoize `coverDataUri(seed, size)` or cache generated strings by seed/size, and add runtime schema validation/version migration around persisted library state before introducing remote sync. This addresses L1 and L3.
