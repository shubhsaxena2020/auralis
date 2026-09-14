# Codex C5 Independent Verification

Target: current `HEAD` `fe664c7` (`Fix blockers found by Codex C4's final release review`).
I read `.audit/codex-c4.md` in full and independently checked each of its four
findings against the current source and a fresh production server.

## Fresh verification commands

| Command | Result |
|---|---|
| `npx tsc --noEmit` | PASS, exit 0, no diagnostics |
| `npx eslint .` | PASS, exit 0, no diagnostics |
| `npm run build` | PASS, exit 0; Next.js 16.3.5 compiled and generated all 8 routes |
| `npx playwright test` | PASS, exit 0; 66 passed, 10 skipped, 0 failed, 76 total |
| `npm run build && npm run start` | PASS; fresh production server started at `http://localhost:4174` (the port was supplied only to avoid an existing process) |

The full Playwright run used a freshly built production server on port 4173.
The four targeted reproductions below were repeated against the separately
fresh server produced by the literal combined build/start command on port
4174. All targeted probes reported zero page errors.

## Original findings

| # | C4 severity and finding | Current status | Independent evidence |
|---|---|---|---|
| 1 | BLOCKING - single-track repeat-context does not restart after `ended` | **FIXED** | Searched for `Ferry Line`, played the one-track search context, changed Repeat from off to context, and dispatched `ended` on the captured audio element. `play()` calls changed from 1 to 2 and the now-playing title remained `Ferry Line`. The same-ID/playing branch at `src/components/PlayerEngine.tsx:51-61` now explicitly calls `restart()`. |
| 2 | BLOCKING - partial persisted playlist record crashes `/library` | **FIXED** | Seeded localStorage with `{ id: "up-bad", trackIds: [], editable: true }`, loaded `/library`, and observed the visible `Your Library` heading plus `Untitled playlist`, with zero `pageerror` events. `src/stores/library-store.ts:134-146` now normalizes missing title, description, coverSeed, and ownerId fields. The checked-in resilience regression also passed. |
| 3 | MAJOR - stale `audio.play()` rejection can pause a newer track | **STILL BROKEN** | Replaced `HTMLMediaElement.prototype.play` with controllable promises. After Play Focus, call 1 belonged to `Low Water`; after Next, call 2 belonged to `Slow Static`. Rejecting call 1 left `Slow Static` selected but changed the UI from Pause to Play (`pauseButtons: 0`, `playButtons: 1`). The catches at `src/components/PlayerEngine.tsx:91-94` and `:129-132` still unconditionally call `setIsPlaying(false)`; `loadedTrackIdRef` prevents one premature call but does not identify or ignore stale play promises. |
| 4 | MAJOR - global shortcuts steal Space/arrows from focused native controls | **FIXED** for the stated shortcut behavior | Focused the native Volume range and pressed ArrowRight: its value changed from 0.80 to 0.81, with no global seek. Focused native Next and pressed Space: the title changed from `Low Water` to `Slow Static`, proving native activation won. `src/components/KeyboardShortcuts.tsx:26-30` now excludes native interactive tags and common interactive roles, and `src/components/TrackRow.tsx:56-63` handles Space for the custom row control. C4's separate structural concern about nested interactive markup still exists in TrackRow, MediaCard, and the mobile PlayerBar, but the reported global-shortcut theft was not reproducible. |

## New regression review

I inspected the complete `fe664c7` source diff and ran the full browser suite.
No additional regression introduced by the repair commit was observed. The
stale play-promise behavior above is an unresolved C4 finding, not a new issue.

## Verdict

REJECT
