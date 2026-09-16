# Auralis P4B integration report

Date: 2026-09-16

## Integrated catalog

- Final merged catalog: 123 tracks
- Previous merged catalog: 52 tracks
- Increase: 71 tracks
- New batch: 71 tracks (`rt11` through `rt81`)
- New batch source counts: 63 verified, 2 candidate, 6 unresolved
- Real-track totals: 81 tracks, 70 artists, 72 albums
- Duplicate track ids: 0
- JSON-to-catalog field mismatches: 0

Verified rows use the supplied YouTube id and channel attribution. Candidate and
unresolved rows retain the supplied id when present but use
`source.verified = false` and have no attribution, so `TrackRow` keeps them
unplayable. The fully unresolved row 81 uses the existing required-schema
`Unknown` artist/album placeholders and duration `0`; no source id was added.

## Migration

`likedSeedVersion` is now 2. Version 1 remains the original nine liked seeds;
version 2 adds only the 63 verified ids from this batch. The existing catalog
seed version remains 1 because this batch does not use `catalogTrackIds` for
catalog membership. The post-hydration persistence write now commits both
version fields, and legacy `hasSeededReferenceLikes: true` is interpreted as
completed version 1 so legacy users receive version 2 once.

Regression coverage verifies the 123-track catalog size, candidate/unresolved
unplayability, deduplication, default liking of a new verified track, and an
explicit unlike surviving reload.

## Data-driven surfaces

No changes were needed in `src/lib/demo-data.ts`. Its merged `tracks`,
`artists`, and `albums` exports already spread the expanded real catalog.
Search, All Songs, Home's Recently Added shelf, and the playlist Add-to-Playlist
picker all read those shared exports; existing route/search/shelf/picker tests
and the new All Songs/migration coverage exercise the resulting integration.

## Verification command output

Integrity summary:

```text
{
  "finalCatalogTracks": 123,
  "previousCatalogTracks": 52,
  "increase": 71,
  "batchTracks": 71,
  "verified": 63,
  "candidate": 2,
  "unresolved": 6,
  "realTracks": 81,
  "realArtists": 70,
  "realAlbums": 72,
  "duplicateTrackIds": 0,
  "mismatches": []
}
```

`npx tsc --noEmit` — exit code 0 (no diagnostics)

`npm run lint` — exit code 0:

```text
> auralis@0.1.0 lint
> eslint
```

`npm run build` — exit code 0:

```text
✓ Compiled successfully in 897ms
  Running TypeScript ...
  Finished TypeScript in 1481ms ...
✓ Generating static pages using 13 workers (9/9) in 976ms
```

`npx playwright test` — exit code 0:

```text
Running 100 tests using 7 workers
90 passed (26.0s)
10 skipped
```
