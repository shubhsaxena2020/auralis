# Codex P3 Independent Adversarial Review

Target: `HEAD` `0561cd8` (`Phase 3: multi-source playback (YouTube Showcase Mode) + desktop/mobile shell upgrade`).

## Scope and conclusion

The implementation does stop the demo `<audio>` element when a YouTube track
becomes current, and the YouTube generation check correctly rejects callbacks
from an older video after a later video effect has started. However, playback
identity is not coordinated by one shared generation across both providers,
YouTube callbacks are not invalidated on unmount, and the store's
single-track `repeat=context` path does not restart a YouTube player that has
ended. These are core playback correctness issues.

## Findings

### 1. HIGH — CONFIRMED: a stale demo `audio.play()` rejection pauses the new YouTube track

Files/lines:

- `src/components/PlayerEngine.tsx:23` — demo-engine generation token.
- `src/components/PlayerEngine.tsx:95-105` — non-demo transition pauses audio but
  returns before incrementing `generationRef`.
- `src/components/PlayerEngine.tsx:117-123` — the synthesized demo play rejection
  mutates global `isPlaying`/error when its captured generation still matches.
- `src/components/PlayerEngine.tsx:149-166` — the other demo play rejection has
  the same provider-blind generation behavior.

The generation is incremented only at `:105`, inside the demo synthesis branch.
When the current track changes from demo to YouTube, the non-demo branch at
`:95-101` calls `audio.pause()` but does not invalidate pending demo play
attempts. Therefore a pending demo `play()` rejection still sees the old
generation as current and calls `setIsPlaying(false)` after the YouTube player
has started.

Deterministic reproduction performed against a fresh production server:

1. Monkey-patch `HTMLMediaElement.play()` to return a manually controlled
   promise.
2. Click `Play Focus`; retain the pending demo play promise.
3. Navigate through the in-app `Reference Liked Songs` link and click
   `Sunburn`.
4. Confirm the YouTube player has issued `playVideo()` while the old audio
   element has received `pause()`.
5. Reject the retained demo promise.

Observed: `Sunburn` remained selected, the YT player went from one play call to
one pause call, and the transport changed from `Pause` to `Play` (three Play
buttons, zero Pause buttons). This is a stale-state failure during the exact
demo-to-YouTube transition. The same pattern applies to the direct restart
catch at `:54-59`.

This probe did not show simultaneous sound: the audio pause at `:99`/`:150`
does stop the demo element before the YouTube player is created/played. It does
show that the single-provider invariant is not fully enforced at the state
boundary, because an old provider operation can control the new provider.

Recommended repair: use a provider/track transition token that is incremented
for every current-track change, including non-demo changes, and require the
captured token plus provider/track identity to match before any async media
rejection changes store state.

### 2. HIGH — CONFIRMED: YouTube callbacks remain live after unmount

Files/lines:

- `src/components/YouTubePlayer.tsx:29-35` — generation is incremented only
  when the effect setup runs.
- `src/components/YouTubePlayer.tsx:40-60` — callbacks check only the
  generation, not a cancellation/unmounted flag.
- `src/components/YouTubePlayer.tsx:65-69` — cleanup sets `cancelled`, destroys
  the player, and nulls the ref, but does not increment the generation.
- `src/components/NowPlayingPanel.tsx:268-276` — closing the panel sets
  `isPlaying` false and then unmounts the YouTube component.

Closing the panel normally clears `isPlaying` before unmount, and if the API
promise is still pending then `playerRef.current` is null and the optional
`destroy()` call is skipped. I found no confirmed evidence that the official
`destroy()` method itself throws for a not-yet-ready player; the API documents
it as removing the iframe. The lifecycle bug is that cleanup does not invalidate
the generation. A queued `onReady`, `onStateChange`, or `onError` from the
destroyed player can therefore pass the guard and write to the global store.

Deterministic reproduction performed with a controlled YT player:

1. Start `Sunburn` so a YT player exists, then click `Close panel`.
2. Confirm cleanup called `destroy()` and the transport shows `Play`.
3. Invoke the retained old player's `onStateChange({ data: 1 })` callback after
   unmount.

Observed: the closed panel's transport changed back to `Pause`, even though
   the player had been destroyed. The same applies to a late `onError`, which
   can set a stale error, and to a late `onReady`, which can set `readyRef` and
   call methods through the shared `playerRef`.

The controlled callback establishes that the stale callback is accepted by
this code. Whether a particular browser/API timing emits a callback after
`destroy()` is provider behavior the implementation must not rely on. Cleanup
should invalidate the generation (and callbacks should also check cancellation)
before destroying the player.

### 3. HIGH — CONFIRMED: single-track `repeat=context` leaves YouTube ended while the store says playing

Files/lines:

- `src/stores/player-store.ts:112-130` — context repeat selects `order[0]`;
  for a one-track order that is the same `currentTrackId`, while preserving
  `isPlaying: s.isPlaying`.
- `src/stores/player-store.ts:153-160` — YouTube's ended callback delegates to
  `onTrackEnded()`/`next()`.
- `src/components/YouTubePlayer.tsx:49-55` — ended only invokes the store
  transition; it does not restart the current YT player when the ID is
  unchanged.

Deterministic reproduction path:

1. Open the one-track real album `/album/ral1` and play `Sunburn`.
2. Cycle Repeat from `off` to `context`.
3. Let the player end (or dispatch the current player's state `0` event).

`next()` finds the only item at the end of the order and selects the same ID.
React therefore does not remount `YouTubePlayer`; no YouTube effect issues a
new `playVideo()` call, and `onTrackEnded()` does not create a seek request for
repeat-context. The player is ended/quiet while the store remains
`isPlaying: true`, so the UI continues to show `Pause`.

The demo path contains an explicit same-ID restart in
`src/components/PlayerEngine.tsx:69-79`; the YouTube path has no equivalent.
This is the same class of state-machine bug previously found in the demo path.

### 4. MEDIUM — CONFIRMED: failed YouTube API loading hangs playback indefinitely

Files/lines:

- `src/lib/youtube-api.ts:19-31` — the shared promise has no script error
  handler and never rejects.
- `src/components/YouTubePlayer.tsx:33-63` — the caller attaches only `.then()`
  and has no failure path.

If the IFrame API script is blocked, offline, refused by a content-security
policy, or fails to call `onYouTubeIframeAPIReady`, `apiPromise` remains
pending forever. Selecting a verified YouTube track has already set
`isPlaying: true` in `player-store.ts:80-93`; the panel opens, but no player is
created and no error resets the store. The transport can remain on `Pause`
indefinitely.

Reproduction: block the request to
`https://www.youtube.com/iframe_api`, select `Sunburn`, and wait. No player
appears and no playback error is surfaced. Add `script.onerror`/promise
rejection and handle it in `YouTubePlayer` by resetting the active playback
state only if the same provider/track generation is still current.

## Requested race/lifecycle checks without a finding

### YouTube ID-change generation

`src/components/YouTubePlayer.tsx:29-35` increments the generation before
starting the API wait, and the API continuation plus all three callbacks check
it at `:34`, `:41`, `:50`, and `:57`. On a later `videoId` effect, cleanup runs
and the new effect increments the generation before the old callback can be
accepted. This correctly guards stale `onReady`, `onStateChange`, and `onError`
for an ID change. It does not cover unmount; see Finding 2.

### Progress interval after destroy

`src/components/YouTubePlayer.tsx:73-81` clears its interval on cleanup, and
each tick checks both `readyRef` and `playerRef.current` before calling
`getCurrentTime`. The video-ID cleanup also nulls the player ref before the new
player is created. Under normal non-throwing cleanup, I found no path for the
poller to call a player method after destruction. The unmount callback issue in
Finding 2 is separate from the interval.

### Simultaneous audible providers

I did not confirm an interleaving that leaves both providers producing sound:
the demo engine pauses its audio for a non-demo current track at
`PlayerEngine.tsx:95-101` and `:149-151`, while the YouTube component is only
rendered for a YouTube source and its player is destroyed on removal. The
confirmed cross-provider failure is stale state/control, not simultaneous
audio. The absence of a shared transition arbiter is why the stale rejection
and callback failures remain possible.

### next/previous/shuffle

`next()` and `previous()` preserve the store's current track and playing flag
across provider changes, and seek requests are ignored by `PlayerEngine` for a
YouTube source (`PlayerEngine.tsx:179-185`) while handled by
`YouTubePlayer.tsx:89-93`. Shuffle only changes queue order at
`player-store.ts:175-182`; `src/components/PlayerBar.tsx:101-124` and
`:201-228` dispatch the same store actions for desktop and mobile transport. I
found no separate shuffle/provider divergence.
The single-track repeat-context case is the repeat-specific exception in
Finding 3.

## Fresh verification commands

All commands were run from the repository root against the current checkout.

| Command | Result |
|---|---|
| `npx tsc --noEmit` | PASS — exit 0, no diagnostics/output |
| `npx eslint .` | PASS — exit 0, no diagnostics/output |
| `npm run build` | PASS — exit 0; Next.js 16.3.5 (Turbopack) compiled, type-checked, and generated 8 routes |
| `npx playwright test` | PASS — exit 0; 66 passed, 10 skipped, 0 failed, 76 total; completed in 18.2s |

The Playwright suite is green but contains no YouTube provider coverage, so it
does not exercise the stale callback, API failure, or YouTube repeat paths above.

## Positive observations

- `src/lib/types.ts:7-12` and `:76-80` make `TrackSource` and `CAPABILITIES`
  explicit, and the UI correctly hides YouTube's unsupported volume control.
- The demo synthesis path now has the generation/loaded-track protections that
  fixed the historical stale `audio.play()` issue for demo-to-demo changes.
- The YouTube loader uses the official IFrame API and does not download or
  extract audio.

## Verdict

REJECT
