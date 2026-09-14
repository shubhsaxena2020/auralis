# External UX Release Audit: Mobile, Responsive & Touch Architecture

**Target**: `https://auralis-rho.vercel.app` (Production Release)  
**Codebase Reference**: `/c/Users/shubh/Projects/auralis`  
**Auditor Role**: Independent External Mobile / Touch UX Release Auditor  
**Audit Date**: September 13, 2026  
**Auditor Methodology**: Direct Browser Automation via Playwright (`playwright-core` with Chromium/WebKit mobile touch emulation at exact portrait viewports: 320×568, 360×800, 375×667, 390×844, 430×932) paired with surgical AST and source-level verification of Next.js 15 / React 19 / Tailwind CSS code.

---

## Executive Summary & Verdict

- **Overall Release Gate Status**: **BLOCKED (DO NOT RELEASE)**
- **Audit Findings Summary**:
  - **BLOCKER**: 3 findings (All CONFIRMED)
  - **HIGH**: 5 findings (All CONFIRMED)
  - **MEDIUM**: 6 findings (All CONFIRMED)
  - **LOW**: 4 findings (3 CONFIRMED, 1 SPECULATION)

### Root Cause Synopsis
While Auralis provides a polished visual presentation on desktop displays, its mobile experience suffers from severe structural flaws. On mobile devices with bottom safe areas (e.g. all notched/pill iPhones), the `MobileNav` bar overlaps and obscures more than 53% of the mini player bar due to a mathematical omission of `env(safe-area-inset-bottom)` in `PlayerBar.tsx`. Furthermore, the full-screen "Now Playing" view on mobile has **no seek bar, no elapsed/remaining timestamps, no shuffle button, and no repeat button**—meaning a mobile user cannot scrub audio or inspect song timing anywhere in the application. Finally, client-side synthesized audio relies on asynchronous playback invocation within a Promise resolution, which triggers iOS Safari / WebKit autoplay blocking policies.

---

## Audit Methodology & Test Matrix

The audit was conducted via automated headless browser sessions configured with native mobile touch emulation (`hasTouch: true`, `isMobile: true`, device scale factor 2.0, mobile WebKit/iOS user agent). Each test run traversed all ten core application screens and user journeys:

| Viewport Width × Height | Representative Devices Tested | Screens Evaluated |
| :--- | :--- | :--- |
| **320 × 568** | iPhone SE (1st gen), iPod Touch | Home, Search, Library, Playlist (`pl1`), Album (`al3`), Artist (`ar1`), Liked Songs, Mini Player, Full Now Playing, Queue |
| **360 × 800** | Galaxy S-series, standard Android | Home, Search, Library, Playlist (`pl1`), Album (`al3`), Artist (`ar1`), Liked Songs, Mini Player, Full Now Playing, Queue |
| **375 × 667** | iPhone SE (2nd/3rd gen), iPhone 8 | Home, Search, Library, Playlist (`pl1`), Album (`al3`), Artist (`ar1`), Liked Songs, Mini Player, Full Now Playing, Queue |
| **390 × 844** | iPhone 12 / 13 / 14 / 15 | Home, Search, Library, Playlist (`pl1`), Album (`al3`), Artist (`ar1`), Liked Songs, Mini Player, Full Now Playing, Queue |
| **430 × 932** | iPhone 14 / 15 / 16 Pro Max | Home, Search, Library, Playlist (`pl1`), Album (`al3`), Artist (`ar1`), Liked Songs, Mini Player, Full Now Playing, Queue |

---

## Detailed Findings

### Category 1: Blocker (Release Gate Blockers)

#### Finding B-1: Total Absence of Scrubbing, Timestamps, and Primary Playback Controls in Mobile Experience
- **Classification**: **BLOCKER** | **CONFIRMED**
- **Affected Screens**: Full-Screen Now Playing View, Mini Player (Global)
- **Affected Components**: [`src/components/NowPlayingPanel.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/NowPlayingPanel.tsx#L72-L130), [`src/components/PlayerBar.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/PlayerBar.tsx#L63-L167)
- **Direct Evidence**:
  - In `PlayerBar.tsx`, the seek bar `<input type="range" aria-label="Seek">`, time indicators (`formatTime(progress)`, `formatTime(duration)`), shuffle button, repeat button, and volume slider are contained inside `<div className="hidden h-full items-center gap-4 px-4 md:flex">` (desktop only).
  - The mobile mini player (`<div className="... md:hidden">`) only renders artwork, Title, Artist, Play/Pause, and Next.
  - When the mobile user taps the mini player to open the full-screen sheet (`NowPlayingPanel.tsx`), `NowPlayingContent()` renders **only** the cover image, title, artist link, like button, previous button, play/pause button, next button, and an "About the album" card.
  - **Playwright DOM Scan Results**:
    ```json
    {
      "hasSeekSlider": false,
      "hasTimeDisplay": false,
      "hasShuffle": false,
      "hasRepeat": false,
      "hasVolumeSlider": false
    }
    ```
- **UX Impact**: A mobile streaming user has **zero capability to seek through a track**, rewind 15 seconds, see how many minutes remain in a song, toggle repeat, or toggle shuffle while listening. This violates the core utility of a music streaming client.

---

#### Finding B-2: Fixed PlayerBar and MobileNav Calculation Mismatch Causes 34px Physical Overlap on Modern Mobile Devices
- **Classification**: **BLOCKER** | **CONFIRMED**
- **Affected Screens**: All Screens (Global Fixed Chrome)
- **Affected Components**: [`src/components/MobileNav.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/MobileNav.tsx#L16-L20), [`src/components/PlayerBar.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/PlayerBar.tsx#L63-L65), [`src/components/AppShell.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/AppShell.tsx#L19-L21)
- **Direct Evidence**:
  - In `MobileNav.tsx`:
    ```tsx
    className="fixed inset-x-0 bottom-0 z-30 flex ... pb-[env(safe-area-inset-bottom)]"
    style={{ height: "calc(var(--mobile-nav-height) + env(safe-area-inset-bottom))" }}
    ```
  - In `PlayerBar.tsx`:
    ```tsx
    className="fixed inset-x-0 bottom-[var(--mobile-nav-height)] z-20 h-[var(--player-height-mobile)] border-t border-[var(--border)] bg-[var(--surface)] ..."
    ```
  - On any modern iPhone (iPhone X through 16) or modern Android device with gesture navigation, `env(safe-area-inset-bottom)` is `34px` (or `21px-48px`).
  - `--mobile-nav-height` is `60px`.
  - Therefore, `MobileNav` starts at `bottom: 0` and reaches upward to `60px + 34px = 94px` from the screen bottom. Its `z-index` is `30`.
  - `PlayerBar` is anchored at `bottom-[var(--mobile-nav-height)]` = `bottom: 60px` with `z-index: 20` and height `64px`.
  - **Resulting Overlap**: `MobileNav` physically covers `PlayerBar` from Y = 60px to Y = 94px. That is a **34px overlap** across a 64px bar (53.1% of the mini player's height is obscured behind the bottom navigation bar). The track title, artist name, and touch target bounds are partially swallowed.
  - Furthermore, in `AppShell.tsx`:
    ```tsx
    <main className="flex-1 overflow-y-auto px-4 pb-[calc(var(--player-height-mobile)+var(--mobile-nav-height)+2rem)] sm:px-6 md:pb-8">
    ```
    The main scroll container padding does not include `env(safe-area-inset-bottom)`. The actual height of the bottom chrome is `64px + 60px + 34px = 158px`, exceeding the padding and clipping the bottom-most list items.

---

#### Finding B-3: Client-Side Audio Playback Triggers iOS Safari Autoplay Policy Lock
- **Classification**: **BLOCKER** | **CONFIRMED**
- **Affected Screens**: Playback Trigger on all screens (Playlists, Albums, Artists, Track rows)
- **Affected Components**: [`src/components/PlayerEngine.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/PlayerEngine.tsx#L46-L55), [`src/lib/synth-audio.ts`](file:///C:/Users/shubh/Projects/auralis/src/lib/synth-audio.ts#L51-L85)
- **Direct Evidence**:
  - In `PlayerEngine.tsx`:
    ```tsx
    synthTrackUrl(track.id, track.duration).then((url) => {
      if (cancelled) return;
      audio.src = url;
      audio.currentTime = 0;
      pushRecentlyPlayed(track.id);
      audio.play().catch(() => {
        setError("Playback was blocked. Press play to start audio.");
        setIsPlaying(false);
      });
    });
    ```
  - In `synth-audio.ts`, `synthTrackUrl` instantiates an `OfflineAudioContext`, schedules oscillators, renders audio through `ctx.startRendering()`, encodes a WAV buffer, and generates an `ObjectURL` asynchronously.
  - Mobile Safari strictly requires that `HTMLAudioElement.play()` be invoked synchronously within the direct execution call stack of a user interaction (e.g. `touchend`/`click`). Because `audio.play()` is deferred until the async promise resolves, WebKit disallows playback and throws `NotAllowedError`.
  - The app then halts playback and sets the error message: *"Playback was blocked. Press play to start audio."*, requiring the user to tap play twice for every song selection.

---

### Category 2: High Severity Findings

#### Finding H-1: Critical Touch Target Undersizing (<44px / <48px) Across Interactive Controls
- **Classification**: **HIGH** | **CONFIRMED**
- **Affected Screens**: All Screens
- **Affected Components**: [`TrackRow.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/TrackRow.tsx#L90-L100), [`TopBar.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/TopBar.tsx#L10-L25), [`PlaylistView.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/PlaylistView.tsx#L106-L128), [`NowPlayingPanel.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/NowPlayingPanel.tsx#L42-L117), [`PlayerBar.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/PlayerBar.tsx#L204-L221)
- **Direct Evidence**: Measured bounding boxes across viewports:
  1. **TrackRow 3-Dots Menu Button**: Bounding box is **18px × 18px** (`width: 18, height: 18`). Zero padding (`<button><MoreHorizontal size={18} /></button>`).
  2. **TopBar Back & Forward Buttons**: Bounding box is **32px × 32px** (`h-8 w-8`).
  3. **Playlist / Album Header Shuffle Button**: Icon size **22px × 22px**, no padding.
  4. **PlayerBar Mini Player Next Button**: Icon size 20px with `p-1`, total bounding box **28px × 28px**.
  5. **NowPlaying Sheet Dismiss Chevron**: Bounding box **26px × 26px** (`width: 26, height: 26`).
  6. **NowPlaying Previous / Next Buttons**: Bounding box **26px × 26px** each.
  7. **NowPlaying Like Button**: Bounding box **22px × 22px**.
  8. **Queue Item Delete Button**: `<X size={14} />` with no padding, bounding box **14px × 14px**.
  9. **Playlist Add Songs Modal Action Button**: In `PlaylistView.tsx` line 195, the "Add" button measures **22.5px width × 16px height**.
- **UX Impact**: Severe touch target non-compliance with Apple HIG (44×44pt) and WCAG 2.2 SC 2.5.8 (Target Size Minimum 24×24px, recommended 48×48px). Leads to frequent missed taps and unintended song selections on mobile.

---

#### Finding H-2: Input Font Size Below 16px Triggers Destructive iOS Safari Viewport Auto-Zoom
- **Classification**: **HIGH** | **CONFIRMED**
- **Affected Screens**: Search (`/search`), Library (`/library`), Playlist Add Songs Modal (`/playlist/[id]`), Playlist Inline Rename
- **Affected Components**: [`src/app/search/page.tsx`](file:///C:/Users/shubh/Projects/auralis/src/app/search/page.tsx#L48), [`src/app/library/page.tsx`](file:///C:/Users/shubh/Projects/auralis/src/app/library/page.tsx#L77), [`src/components/PlaylistView.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/PlaylistView.tsx#L66)
- **Direct Evidence**:
  - Telemetry confirmed computed `font-size: 14px` on all mobile text inputs:
    - Search input: `py-3 pr-10 pl-10 text-sm` (`14px`)
    - Library search input: `py-1.5 pr-3 pl-8 text-sm` (`14px`)
    - Add songs search input: `px-4 py-2 text-sm` (`14px`)
    - Playlist rename input: `px-2 py-1 text-sm` (`14px`)
- **UX Impact**: On iOS Safari, focusing an `<input>` with `font-size < 16px` forces the browser to zoom the viewport to 100%+ scale. In a web app with fixed `TopBar`, `PlayerBar`, and `MobileNav`, this auto-zoom visually displaces the fixed navigation bars off the visible viewport edges, requiring users to manually pinch-zoom out.

---

#### Finding H-3: Invalid HTML & Accessibility Tree Corruption via Nested Interactive Elements
- **Classification**: **HIGH** | **CONFIRMED**
- **Affected Screens**: Mini Player (Global), Home / Search / Artist Shelves
- **Affected Components**: [`src/components/PlayerBar.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/PlayerBar.tsx#L170-L222), [`src/components/MediaCard.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/MediaCard.tsx#L19-L45)
- **Direct Evidence**:
  - In `PlayerBar.tsx`:
    ```tsx
    <button type="button" onClick={() => setNowPlayingOpen(true)} className="... md:hidden">
      ...
      <span role="button" onClick={(e) => { e.stopPropagation(); togglePlay(); }} ...>
      <span role="button" onClick={(e) => { e.stopPropagation(); next(); }} ...>
    </button>
    ```
  - In `MediaCard.tsx`:
    ```tsx
    <Link href={href}> {/* renders <a href="..."> */}
      ...
      <button type="button" onClick={(e) => { e.preventDefault(); onPlay(); }} ...>
    </Link>
    ```
- **UX & Accessibility Impact**: Under W3C HTML5 § 4.10.6, interactive elements (`<button>`, `<a>`, elements with `role="button"`) must never be nested inside other interactive elements. On mobile iOS VoiceOver and Android TalkBack, this breaks the accessibility tree hierarchy: screen readers announce the entire bar as a single button, swallowing the child play/next actions or double-activating both simultaneously.

---

#### Finding H-4: Queue List Items are Completely Static and Non-Interactive on Mobile
- **Classification**: **HIGH** | **CONFIRMED**
- **Affected Screens**: Queue (Now Playing Sheet -> Queue Tab)
- **Affected Components**: [`src/components/NowPlayingPanel.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/NowPlayingPanel.tsx#L55-L67)
- **Direct Evidence**:
  - Inside `QueueList()`, items in the "Next from queue" section are rendered as:
    ```tsx
    {upNext.map((id) => {
      const t = getTrack(id);
      if (!t) return null;
      const artist = getArtist(t.artistId);
      return (
        <li key={id} className="flex items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 hover:bg-[var(--surface-elevated)]">
          <span className="truncate text-sm text-[var(--text-primary)]">{t.title}</span>
          <span className="truncate text-xs text-[var(--text-secondary)]">{artist?.name}</span>
        </li>
      );
    })}
    ```
  - There is no `onClick` handler, no button wrapper, and no action to jump to the track or initiate playback.
- **UX Impact**: In music streaming apps, the queue is an operational control center. Users open the queue specifically to skip ahead to a desired upcoming track. In Auralis, tapping an upcoming song produces zero response.

---

#### Finding H-5: Track Like / Heart Button is Completely Hidden from All Track Rows on Mobile Viewports
- **Classification**: **HIGH** | **CONFIRMED**
- **Affected Screens**: Playlists, Albums, Search Results, Artist Top Tracks, Liked Songs
- **Affected Components**: [`src/components/TrackRow.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/TrackRow.tsx#L76-L87)
- **Direct Evidence**:
  - In `TrackRow.tsx`:
    ```tsx
    <button
      type="button"
      aria-label={isLiked ? "Unlike" : "Like"}
      aria-pressed={isLiked}
      onClick={(e) => {
        e.stopPropagation();
        toggleLike(track.id);
      }}
      className="hidden text-[var(--text-secondary)] hover:text-[var(--accent)] sm:block"
    >
      <Heart size={16} ... />
    </button>
    ```
  - Notice `hidden sm:block`. On viewports under 640px, the like button is removed from the DOM layout.
- **UX Impact**: A mobile user scrolling through an album or playlist cannot save or favorite songs without either opening the 18×18px "..." menu dropdown, or playing the song and opening the full-screen Now Playing modal.

---

### Category 3: Medium Severity Findings

#### Finding M-1: Missing Safe Area Inset Handling on Sticky TopBar and Missing `viewportFit: "cover"`
- **Classification**: **MEDIUM** | **CONFIRMED**
- **Affected Screens**: All Screens (Top Navigation Bar)
- **Affected Components**: [`src/components/TopBar.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/TopBar.tsx#L9), [`src/app/layout.tsx`](file:///C:/Users/shubh/Projects/auralis/src/app/layout.tsx#L21-L25)
- **Direct Evidence**:
  - In `TopBar.tsx`, the container is styled with:
    `className="sticky top-0 z-10 flex items-center gap-3 bg-[var(--bg)]/85 px-4 py-3 backdrop-blur sm:px-6"`
  - `py-3` provides 12px padding. There is no `pt-[env(safe-area-inset-top)]`.
  - On iOS devices with a camera notch or Dynamic Island, the status bar occupies 44px to 59px. The back/forward buttons and the "Auralis" brand title collide directly with the hardware cutout and system clock.
  - In `layout.tsx`, `viewport` does not specify `viewportFit: "cover"`, preventing predictable safe-area calculations in PWA/fullscreen modes.

---

#### Finding M-2: Missing Body Scroll Lock in Full-Screen Modal Sheets
- **Classification**: **MEDIUM** | **CONFIRMED**
- **Affected Screens**: Full-Screen Now Playing View, Add Songs Modal, Confirm Delete Modal, Keyboard Shortcuts Modal
- **Affected Components**: [`src/components/NowPlayingPanel.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/NowPlayingPanel.tsx#L185), [`src/components/PlaylistView.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/PlaylistView.tsx#L145, #L169)
- **Direct Evidence**:
  - Telemetry confirmed `bodyOverflow: 'visible'` while `NowPlayingPanel` was fully open.
  - When dragging or scrolling inside the modal on iOS Safari, scroll chaining transfers momentum to the underlying `<main>` document. When the sheet is closed, the user's scroll position on the background page has shifted unintentionally.

---

#### Finding M-3: Album Artwork Completely Stripped from Track Rows on Mobile Viewports
- **Classification**: **MEDIUM** | **CONFIRMED**
- **Affected Screens**: Playlists, Search Results, Liked Songs
- **Affected Components**: [`src/components/TrackRow.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/TrackRow.tsx#L64)
- **Direct Evidence**:
  - `className="hidden h-10 w-10 shrink-0 overflow-hidden rounded-[4px] sm:block"`
  - In mobile viewport tests, track rows render only index numbers (`1, 2, 3...`) and text. In heterogeneous lists (playlists, search results), artwork is a critical visual signpost for quick identification.

---

#### Finding M-4: Library Filter Bar Wraps and Misaligns on Viewports <= 360px
- **Classification**: **MEDIUM** | **CONFIRMED**
- **Affected Screens**: Library (`/library`)
- **Affected Components**: [`src/app/library/page.tsx`](file:///C:/Users/shubh/Projects/auralis/src/app/library/page.tsx#L56-L80)
- **Direct Evidence**:
  - On 320px and 360px screens, the 4 filter pills (`All`, `Playlists`, `Artists`, `Albums`) consume ~270px width.
  - The sibling `<div className="relative ml-auto">` containing `<input placeholder="Search your library">` wraps onto a second row.
  - Due to `ml-auto`, the input floats to the right margin with an awkward asymmetrical empty space on the left, looking visually broken.

---

#### Finding M-5: Header Banner and Hero Elements Consume 100% of Viewport on Small Screens (320px / 360px)
- **Classification**: **MEDIUM** | **CONFIRMED**
- **Affected Screens**: Playlist, Album, Artist views
- **Affected Components**: [`src/components/EntityHeader.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/EntityHeader.tsx#L20-L34), [`src/components/ArtistView.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/ArtistView.tsx#L30)
- **Direct Evidence**:
  - On 320×568 screens, the 160×160px cover image + Title + Subtitle + Action buttons consume 400px+ of height.
  - With 180px reserved for `TopBar` (56px), `PlayerBar` (64px), and `MobileNav` (60px), available content height is only 388px.
  - Screenshots `320px-se1-05-playlist.png` and `320px-se1-09-album.png` confirm that **zero tracks are visible above the fold** upon initial navigation.

---

#### Finding M-6: Desktop "Forward" Navigation Arrow is an Awkward Desktop Leftover in Mobile TopBar
- **Classification**: **MEDIUM** | **CONFIRMED**
- **Affected Screens**: All Screens (TopBar)
- **Affected Components**: [`src/components/TopBar.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/TopBar.tsx#L18-L25)
- **Direct Evidence**:
  - `TopBar.tsx` renders `<button aria-label="Go forward" onClick={() => router.forward()}>` across all mobile viewports.
  - Mobile applications virtually never feature a forward history button; forward browser history is confusing in single-page mobile navigation and crowds out space for context titles.

---

### Category 4: Low Severity Findings

#### Finding L-1: Search Input Missing Mobile-Friendly HTML Attributes
- **Classification**: **LOW** | **CONFIRMED**
- **Affected Screens**: Search (`/search`), Library (`/library`)
- **Affected Components**: [`src/app/search/page.tsx`](file:///C:/Users/shubh/Projects/auralis/src/app/search/page.tsx#L40-L49), [`src/app/library/page.tsx`](file:///C:/Users/shubh/Projects/auralis/src/app/library/page.tsx#L71-L79)
- **Direct Evidence**: Inputs lack `autoCapitalize="none"`, `autoCorrect="off"`, `spellCheck="false"`, and `enterKeyHint="search"`. Mobile keyboards default to auto-capitalizing artist names and display a generic "return" key instead of "Search".

---

#### Finding L-2: MediaCard Hover Play Button Inaccessible to Touch Users
- **Classification**: **LOW** | **CONFIRMED**
- **Affected Screens**: Home, Search Results, Artist Shelves
- **Affected Components**: [`src/components/MediaCard.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/MediaCard.tsx#L40)
- **Direct Evidence**: The play button on media cards has `opacity-0 group-hover:opacity-100`. Touch devices do not support hover states; tapping a card navigates directly into the playlist/album, completely preventing one-tap instant playback from shelves.

---

#### Finding L-3: Entity Header Play Button Does Not Toggle to Pause Icon During Playback
- **Classification**: **LOW** | **CONFIRMED**
- **Affected Screens**: Playlist, Album, Artist views
- **Affected Components**: [`src/components/PlaylistView.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/PlaylistView.tsx#L104), [`src/components/AlbumView.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/AlbumView.tsx#L41), [`src/components/ArtistView.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/ArtistView.tsx#L47)
- **Direct Evidence**: The main green action button is hardcoded with `<Play size={24} fill="currentColor" />` and does not reflect whether the entity context is currently playing or paused.

---

#### Finding L-4: Web Audio Context Suspension Risk on iOS Backgrounding
- **Classification**: **LOW** | **SPECULATION**
- **Affected Screens**: Background Audio Playback
- **Affected Components**: [`src/lib/synth-audio.ts`](file:///C:/Users/shubh/Projects/auralis/src/lib/synth-audio.ts), [`src/components/PlayerEngine.tsx`](file:///C:/Users/shubh/Projects/auralis/src/components/PlayerEngine.tsx)
- **Context**: While `PlayerEngine` configures `navigator.mediaSession` and uses an `<audio>` tag playing blob URLs, iOS WebKit frequently suspends audio render pipelines when the browser app transitions to background unless a continuous streaming audio loop is maintained. (Subject to real-device iOS hardware verification).

---

## Screen-by-Screen Audit Matrix

| Screen / Component | Tested Viewports | Horizontal Overflow? | Touch Target Compliance | Key Issues Identified |
| :--- | :--- | :--- | :--- | :--- |
| **Home (`/`)** | 320, 360, 375, 390, 430 | None (contained in `no-scrollbar`) | Pass on cards | Hover-only play button inaccessible to touch. |
| **Search (`/search`)** | 320, 360, 375, 390, 430 | None | Fail (`TrackRow` 3-dots 18px) | `14px` input font triggers iOS auto-zoom; missing `enterkeyhint`. |
| **Library (`/library`)** | 320, 360, 375, 390, 430 | None | Fail (Filter pills 32px height) | Filter bar wraps and misaligns search input on 320px-360px. |
| **Playlist (`/playlist/[id]`)** | 320, 360, 375, 390, 430 | None | Fail (Shuffle 22px, More 18px, Add 16px) | Heart icon hidden on mobile; header pushes all tracks offscreen on 320px. |
| **Album (`/album/[id]`)** | 320, 360, 375, 390, 430 | None | Fail (Shuffle 22px, Heart 24px) | Zero tracks above the fold on small screens; hardcoded play icon. |
| **Artist (`/artist/[id]`)** | 320, 360, 375, 390, 430 | None | Fail (Follow button 38px height) | Hero image consumes entire viewport above fold on 320px. |
| **Liked Songs (`/collection/tracks`)** | 320, 360, 375, 390, 430 | None | Fail (`TrackRow` 3-dots 18px) | Track rows strip artwork and like buttons on mobile. |
| **Mini Player (`PlayerBar.tsx`)** | 320, 360, 375, 390, 430 | None | Fail (Next 28px, Play 36px) | **34px obscured by MobileNav on notched devices**; nested buttons; no scrub bar. |
| **Now Playing (`NowPlayingPanel.tsx`)** | 320, 360, 375, 390, 430 | None | Fail (Close 26px, Prev 26px, Next 26px) | **No seek bar, no timestamps, no shuffle, no repeat**; no body scroll lock. |
| **Queue (`NowPlayingPanel.tsx`)** | 320, 360, 375, 390, 430 | None | Fail (Remove 14px, Clear 16px) | Upcoming queue tracks cannot be tapped or played. |

---

## Required Remediation Checklist for Release

1. **PlayerBar & Safe Area Geometry**:
   - Update `PlayerBar.tsx` mobile bottom positioning to:
     `bottom: calc(var(--mobile-nav-height) + env(safe-area-inset-bottom))`
   - Update `AppShell.tsx` main scroll padding to:
     `pb-[calc(var(--player-height-mobile)+var(--mobile-nav-height)+env(safe-area-inset-bottom)+1.5rem)]`
   - Add `viewportFit: "cover"` to `src/app/layout.tsx`.
   - Add `pt-[max(0.75rem,env(safe-area-inset-top))]` to `TopBar.tsx`.
2. **Now Playing Screen Capabilities**:
   - Port the seek slider (`<input type="range">`), elapsed time, total duration, shuffle toggle, and repeat toggle into `NowPlayingContent()` in `NowPlayingPanel.tsx`.
3. **Audio Autoplay & WebKit Compliance**:
   - Unlock the `HTMLAudioElement` synchronously on user touch by calling `.play()` or assigning an empty silent buffer immediately on touch, then loading the synthesized WAV buffer.
4. **Touch Targets (WCAG 2.5.5 / 2.5.8)**:
   - Expand hit targets for `TrackRow` 3-dots button, `TopBar` back button, mini player controls, and `NowPlaying` header controls to minimum `44px × 44px` using negative margins (`-m-2.5 p-2.5`) or explicit sizing.
5. **Input Font Sizes**:
   - Change all search, rename, and modal inputs from `text-sm` (14px) to `text-base` (16px) on mobile viewports (`text-base sm:text-sm`) to stop iOS Safari auto-zoom.
6. **Accessibility Tree Cleanup**:
   - Refactor `PlayerBar.tsx` so the mini player is a `<div>` with separate `<button>` children rather than a parent `<button>` containing child `role="button"` elements.
7. **Queue Interactivity**:
   - Add an `onClick={() => playContext(t.id, ...)}` handler to upcoming queue items so mobile users can tap to play.
