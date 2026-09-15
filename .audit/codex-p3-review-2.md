# Codex P3 Independent Adversarial Review — Round 2

Target: `HEAD` `96febb2` (`Fix provider-exclusivity race and lifecycle bugs found by adversarial review`).

## Summary

All four original findings are fixed in the current code paths and were confirmed with fresh browser probes. TypeScript, ESLint, production build, and the existing Playwright suite are also green. However, the current app still mounts two `YouTubePlayer` instances whenever the Now Playing panel is open: the desktop and mobile panel branches each render `NowPlayingContent`. A mocked browser probe observed two players and two `playVideo()` calls for one selected track. This is a core single-player/playback-exclusivity defect, but it is pre-existing: `NowPlayingPanel.tsx` is not changed by `96febb2`. No new regression attributable to the fix commit was found.

## Original findings

| # | Status | Evidence |
|---|---|---|
| 1 | **FIXED** | `PlayerEngine.tsx:95-105` now bumps `generationRef` on every non-demo transition after pausing the demo audio. In a live mocked browser, one pending demo `play()` rejection was retained, the app switched to mocked YouTube playback (`playCalls: [1, 1]` for the two currently mounted players), and rejecting the old promise left the YouTube transport in the playing/Pause state instead of changing it to Play. |
| 2 | **FIXED** | `YouTubePlayer.tsx:81-91` sets `cancelled`, increments `generationRef` before `destroy()`, clears readiness, and nulls the player ref. After closing the panel, the probe recorded `destroyCalls: [[1, 0], [1, 0]]`; invoking retained old players’ `onStateChange({ data: 1 })` callbacks did not restore a Pause transport. |
| 3 | **FIXED** | `YouTubePlayer.tsx:54-65` now compares the post-`onTrackEnded()` track and playing state and, for same-track repeat, calls `seekTo(0, true)` followed by `playVideo()`. On `/album/ral1`, after enabling Repeat: context and emitting a mocked ended event, the player changed from one to two `playVideo()` calls and recorded `seekCalls: [[0, true]]`. |
| 4 | **FIXED for script-load failure** | `youtube-api.ts:19-36` attaches `script.onerror`, rejects the shared promise, and resets `apiPromise`; `YouTubePlayer.tsx:75-79` surfaces the failure and clears `isPlaying`. With the browser route for `**/iframe_api` forced to HTTP 500, selecting Sunburn produced the exact visible error `This source can't be played here. Try another track, or open it on YouTube.` instead of leaving playback pending indefinitely. |

## Additional issue found

**Blocking, pre-existing duplicate YouTube players:** `NowPlayingPanel.tsx:281-311` renders desktop content and `:317-342` renders mobile content whenever the panel is open. Both branches call `NowPlayingContent`, which contains `YouTubePlayer` at `:145`. The live mocked browser observed two `YT.Player` constructions and both received `playVideo()`. In a real browser this can produce duplicate YouTube audio and duplicate ended callbacks (including advancing the queue twice). `git diff HEAD^ HEAD` confirms that this file is outside fix commit `96febb2`, so it is not a regression introduced by the fix, but it remains a current playback-engine blocker that the prior review did not cover.

The loader fix also does not time out if a script returns successfully but never invokes `onYouTubeIframeAPIReady`; that is a residual defensive gap distinct from the reproduced script-load error and was not introduced by `96febb2`.

## Fresh verification

| Command | Result |
|---|---|
| `npx tsc --noEmit` | PASS — exit 0, no diagnostics/output |
| `npx eslint .` | PASS — exit 0, no diagnostics/output |
| `npm run build` | PASS — exit 0; Next.js 16.3.5 compiled successfully, type-checked, generated 8 routes |
| `npx playwright test` | PASS — exit 0; 66 passed, 10 skipped, 0 failed, 76 total, 39.4s. The suite has no YouTube-provider coverage. |

REJECT
