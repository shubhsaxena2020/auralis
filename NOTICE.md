# Third-party notices

## Audio

Auralis Demo Mode ships **no licensed or copyrighted audio**. Every "track" is a
short melody synthesized entirely in the browser at playback time
(`src/lib/synth-audio.ts`), deterministically seeded from the track id via the
Web Audio `OfflineAudioContext` API, then encoded to a WAV blob. Nothing is
downloaded, scraped, or ripped from any streaming service.

## Artwork

All cover art is procedurally generated SVG (`src/lib/cover.ts`), seeded from
each entity's id. No third-party images are used.

## Catalog data

All artist, album, playlist, and track names are original and fictional
(`src/lib/demo-data.ts`). Any resemblance to real artists or releases is
coincidental.

## Spotify

Auralis is an independent project. It is not affiliated with, sponsored by,
or endorsed by Spotify AB. "Spotify Mode" (see `src/lib/spotify.ts` and
`/settings`) is an optional, unimplemented integration point reserved for a
future official OAuth + Web Playback SDK integration — see the README for
current status.
