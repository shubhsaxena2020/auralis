# Auralis

A premium, original music-streaming demo built with Next.js, TypeScript, and
Tailwind CSS. Not affiliated with Spotify or any other streaming service.

## Capabilities (Demo Mode — no account or credentials required)

- Home, Search (debounced, grouped results), Library, Liked Songs, Playlist,
  Album, and Artist pages backed by an original fictional catalog
- Full player: play/pause, seek, previous/next, shuffle, repeat (off / context
  / one), volume/mute, centralized queue (context queue + manual "add to
  queue" + history), Media Session integration for OS-level controls
- Locally editable playlists: create, rename, delete, add/remove tracks
- Liked songs, followed artists, saved albums, recent searches, recently
  played — all persisted to `localStorage`
- Keyboard shortcuts: Space (play/pause), ←/→ (seek), M (mute), Ctrl/Cmd+K
  (search), Esc (close panels), ? (shortcut help)
- Responsive: distinct desktop (sidebar + right panel) and mobile (bottom nav
  + mini player + full-screen Now Playing) layouts
- No third-party audio or images — see [`NOTICE.md`](./NOTICE.md)

## Spotify Mode

Reserved behind a provider boundary (`src/lib/spotify.ts`) but **not
implemented** in this build — no OAuth flow or Web Playback SDK integration
exists yet. The `/settings` page reports whether the required environment
variables are present. See `.env.example` for the variable names Spotify Mode
would need once built.

## Tech stack

Next.js 16 (App Router, TypeScript), Tailwind CSS 4, Zustand (player + library
state), Lucide icons, native `HTMLAudioElement` + Web Audio for playback.

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Testing

`tsc --noEmit`, `eslint .`, and `next build` all pass with zero errors.

An automated Playwright suite lives in `tests/` — 65 passing tests across two
projects:

```bash
npx playwright test              # desktop (Chromium, 1440x900) + mobile (Pixel 5)
npx playwright test --project=desktop
npx playwright test --project=mobile
```

It covers the app shell, search (including a stale-results and no-results
regression), the player state machine (play/pause/seek/next/previous/shuffle/
repeat/mute), the queue (manual queue precedence, shuffle display, resuming a
playlist after a manual detour), likes and playlist CRUD with reload
persistence, direct-route refreshes, keyboard shortcuts, and resilience against
corrupted `localStorage`. Several tests are explicit regressions for real bugs
found during a Phase 2 multi-agent audit (see `.audit/consolidated.md`) — most
notably: shuffle used to make playback stop dead after one track, and a
malformed persisted-state value used to crash the app permanently.

Nine tests are intentionally skipped on the mobile project rather than faked
green: shuffle, repeat, volume/mute, the seek bar, and the Previous button are
desktop-only transport controls not yet present in the mobile Now Playing
view — a real, documented gap, not a masked failure.

## Known limitations

- **Mobile transport surface is reduced.** The mobile Now Playing view has no
  seek bar, timestamps, shuffle, or repeat — only play/pause/next. Reaching
  full transport control requires the desktop layout.
- **iOS Safari autoplay policy.** `audio.play()` is called after an async
  Web Audio synthesis step, which can fall outside the original tap's gesture
  window on strict WebKit engines (confirmed via automated Playwright/WebKit
  testing, not yet verified on a physical iOS device). When blocked, a toast
  now explains it and a second tap reliably works — but a proper fix would
  pre-synthesize audio ahead of the gesture.
- Spotify Mode is not implemented (see above); no Spotify API 2026
  compatibility work applies since no integration exists yet.
- No visual-regression/screenshot test suite is checked in — screenshot
  review during development was manual.
- The `MusicProvider` boundary is aspirational: UI components currently
  import the demo catalog directly rather than through a swappable interface.
  Correct to fix before a second (e.g. Spotify) data source is added; not a
  functional defect for a single-provider app today.
- A handful of icon-only controls (queue remove/clear, TopBar back/forward)
  remain below the 44px touch-target recommendation; the two most-used ones
  (Like, track-row More options) were enlarged in this pass.
- Dynamic routes (`/album/[id]`, `/artist/[id]`, `/playlist/[id]`) don't call
  `notFound()` for unknown ids (they render a friendly in-page message
  instead) and don't set per-route `<title>` metadata.
