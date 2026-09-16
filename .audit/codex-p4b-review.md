# Independent adversarial review: P4B catalog expansion

Date: 2026-09-16

## Scope and method

Reviewed the actual checkout, not `.audit/codex-p4b-integration.md` as an authority.

- `git log --oneline -5` shows HEAD at `481faf7 Phase 4: catalog/library/Home reconstruction, playlist CRUD, real YouTube volume`.
- The catalog expansion was staged but not committed in `src/lib/real-tracks.ts`, `src/stores/library-store.ts`, and `tests/catalog-reconstruction.spec.ts`.
- The authoritative `.audit/p4b-final.json` independently reports 71 rows: 63 `verified`, 2 `candidate`, and 6 `unresolved`.
- Real Chromium browser checks used the running app and the official YouTube IFrame embeds. No source-status data or research files were changed.

## Findings

### 1. Home Recently Added omitted the expanded catalog — REPRODUCED AND FIXED

Before the fix, the live Home snapshot showed the `Recently Added` shelf containing `Sunburn` through the original unresolved `Get High`; `MONTAGEM ROOMLOST - Slowed` was absent from that shelf and appeared only in `Jump Back In` after it had been played. The root cause was `src/app/page.tsx:47`, which sorted all tracks and took the first 10. Because the original `rt1`–`rt10` entries occupied those positions, no new-batch track appeared.

The regression test was written first and failed as expected:

```text
Error: expect(locator).toBeVisible() failed
Locator: ...getByText('MONTAGEM ROOMLOST - Slowed', { exact: true })
1 failed
```

The surgical fix filters the Home shelf to `track.source.verified` before sorting and slicing. This also prevents Home's MediaCard play action from exposing an unverified source. The test then passed:

```text
1 passed (11.7s)
```

Post-fix live snapshot evidence:

```text
Recently Added
MONTAGEM ROOMLOST - Slowed
LXSTFFACE
```

The same shelf contains no `Get High` card after the fix.

### 2. Versioned liked-seed migration — COULD NOT REPRODUCE

Live localStorage fixture: `catalogSeedVersion=1`, `likedSeedVersion=1`, existing `likedTrackIds=["rt2"]`.

After loading Liked Songs:

```text
catalogSeedVersion=1
likedSeedVersion=2
likedTrackIds contained rt2 and all 63 new verified IDs
unique likedTrackIds count equaled likedTrackIds length
```

After unliking `rt12` and reloading:

```text
likedSeedVersion=2
rt12 absent from likedTrackIds
```

No duplicate was introduced and the existing like survived.

### 3. Eight verified tracks played through one YouTube iframe — COULD NOT REPRODUCE

Each tuple below is `(iframe count, visible Pause-button count, Now Playing title)`. The two Pause buttons are the mini-player and Now Playing controls; they establish `isPlaying=true`.

```text
rt12: (1, 2, MONTAGEM ROOMLOST - Slowed)
rt13: (1, 2, Hard efect center)
rt14: (1, 2, EXTINCTIO - SLOWED & REVERBED)
rt20: (1, 2, MTG DIABÓLICA)
rt31: (1, 2, One Dance (feat. WizKid & Kyla))
rt63: (1, 2, Automotivo Blindado)
rt67: (1, 2, Udaarian)
rt77: (1, 2, MONTAGEM ALQUIMIA - SLOWED)
```

This includes multi-artist tracks. A Unicode-script check over rows 11–81 found zero non-Latin-script titles, so there was no qualifying non-Latin title in the new batch to test. Accented Latin titles such as `SUPERSÓNICO` and `MTG DIABÓLICA` are not non-Latin scripts.

### 4. Candidate and unresolved playback gating — COULD NOT REPRODUCE

All Songs exposed 9 disabled rows: the 8 new candidate/unresolved tracks plus the original unresolved `rt10`. Their visible text included `Source not matched yet`. Clicking every disabled All Songs row produced:

```text
disabled rows=9, iframe count=0, Pause count=0, Nothing playing=true
```

Album-page checks covered the six unresolved tracks and both candidates. `ral47` contains both candidate tracks; the other album pages contain one disabled row each:

```text
ral11: (1 disabled, source text present, 0 iframes)
ral34: (1, true, 0)
ral35: (1, true, 0)
ral36: (1, true, 0)
ral47: (2, true, 0)
ral67: (1, true, 0)
ral72: (1, true, 0)
```

Search checks used `Get High`, `Never a Lame`, `Waiting For Love - Sped Up`, `One of a Kind`, `QUE PASA - Slowed`, `QUE PASA - Ultra Slowed`, `Esse Não é Meu Fim`, and `MONTAGEM ARCANO`. Each result was disabled. Clicking each search result left `iframe count=0` and `Pause count=0`.

### 5. Single active provider / single iframe under rapid switching — COULD NOT REPRODUCE

In one live browser session, playback was switched rapidly across an old verified YouTube track, a new verified YouTube track, and a demo track:

```text
old rt1: (1 iframe, Sunburn, 2 Pause buttons)
new rt12: (1 iframe, MONTAGEM ROOMLOST - Slowed, 2 Pause buttons)
demo al1-t1: (0 iframes, Low Water, 2 Pause buttons, Nothing playing=false)
```

The old YouTube iframe was replaced by the new one, and the YouTube iframe was removed when the demo provider became active. No duplicate iframe or competing visible provider was observed.

### 6. ID collision audit — COULD NOT REPRODUCE

The independent source scan reported:

```text
track counts: total=81 new=71 old=10
artist counts: total=70 new=60 old=10
album counts: total=72 new=62 old=10
track collisions with old real/demo=0
artist collisions with old real/demo=0
album collisions with old real/demo=0
duplicate track ids=0
duplicate artist ids=0
duplicate album ids=0
```

### 7. Catalog surfaces — COULD NOT REPRODUCE after the Home fix

- All Songs: live heading reported `123 songs`; real names such as `MONTAGEM ROOMLOST - Slowed` and `Automotivo Blindado` were present.
- Search: `QUE PASA - Slowed` returned a real named row, and the candidate row remained disabled.
- Home Recently Added: post-fix snapshot contained `MONTAGEM ROOMLOST - Slowed` in that shelf.
- Playlist Add songs picker: searching `Automotivo Blindado` returned both `Automotivo Blindado` and `Phonk Automotivo Blindado (Slowed & Reverb)` with Add buttons.

### 8. Non-Latin-title condition — FALSE ALARM

The condition did not arise: a Node Unicode-script check over all 71 new titles reported:

```text
batch rows=71 non-Latin-script titles=0
```

## Required command results

All four required commands were rerun after the fix.

### `npx tsc --noEmit`

```text
exit code 0
no output
```

### `npm run lint`

```text
> auralis@0.1.0 lint
> eslint

exit code 0
```

### `npm run build`

```text
> auralis@0.1.0 build
> next build

▲ Next.js 16.3.5 (Turbopack)
✓ Compiled successfully in 922ms
✓ Generating static pages using 13 workers (9/9) in 968ms
exit code 0
```

### `npx playwright test`

```text
Running 102 tests using 7 workers
10 skipped
92 passed (29.5s)
exit code 0
```

The skips are the existing mobile/desktop capability skips in the repository suite; there were no failures.

## Verdict

Approve after the surgical Home Recently Added fix. The catalog expansion, migration, playback gating, provider lifecycle, ID namespace, and required catalog surfaces were independently verified. The only genuine defect found was fixed in `src/app/page.tsx`, with a regression test added in `tests/catalog-reconstruction.spec.ts`.
