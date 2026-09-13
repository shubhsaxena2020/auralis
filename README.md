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

## Testing performed

- `tsc --noEmit`, `eslint .`, and `next build` all pass with zero errors
- Manual Playwright verification: home/search/library/artist/liked-songs
  pages, desktop (1440px) and mobile (390px) viewports, zero console errors
  or warnings, real audio playback confirmed (progress advances), like state
  persisting across navigation
- No automated Playwright/axe test suite was written in this pass — see
  Known limitations

## Known limitations

- No automated test suite (Playwright/axe) is checked in; verification was
  manual only
- Spotify Mode is not implemented (see above)
- No real Spotify API 2026 compatibility work applies, since no Spotify
  integration exists yet
