import type { Album, Artist, Playlist, Track } from "./types";

// "Reference Liked Songs" — a real-track showcase reproducing the user's
// supplied Liked Songs screenshot. Every YouTube id below was independently
// verified via the YouTube oEmbed endpoint (exact title + uploading channel
// match) before being marked verified. Playback flows through the official
// YouTube IFrame Player API only — no audio is downloaded, extracted, or
// rehosted. See NOTICE.md.
//
// "Get High" (row 10 in the source screenshot) could not be resolved to a
// specific real recording within a reasonable research budget — the artist
// row was obscured in the screenshot and "Get High" matches many unrelated
// releases. Rather than guess, it is included with an unresolved source and
// disabled playback.

export const realArtists: Artist[] = [
  { id: "rar1", name: "Brian Cheng", genre: "Singer-Songwriter", coverSeed: "real-brian-cheng", bio: "Real artist. Metadata shown for reference only." },
  { id: "rar2", name: "Alka Yagnik, Arijit Singh", genre: "Bollywood", coverSeed: "real-tamasha", bio: "Real artists. Metadata shown for reference only." },
  { id: "rar3", name: "Oxlade", genre: "Afrobeats", coverSeed: "real-oxlade", bio: "Real artist. Metadata shown for reference only." },
  { id: "rar4", name: "DJ FallThox, cape", genre: "Phonk", coverSeed: "real-fallthox", bio: "Real artists. Metadata shown for reference only." },
  { id: "rar5", name: "ICEDMANE, DYSMANE", genre: "Phonk", coverSeed: "real-icedmane", bio: "Real artists. Metadata shown for reference only." },
  { id: "rar6", name: "HELLBLADE, MATORO", genre: "Phonk", coverSeed: "real-hellblade", bio: "Real artists. Metadata shown for reference only." },
  { id: "rar7", name: "SABI, MIA BOYKA", genre: "Russian Pop", coverSeed: "real-sabi", bio: "Real artists. Metadata shown for reference only." },
  { id: "rar8", name: "Lilithzplug", genre: "Phonk", coverSeed: "real-lilithzplug", bio: "Real artist. Metadata shown for reference only." },
  { id: "rar9", name: "CHROMANCE, Marcus Layton", genre: "Synthwave", coverSeed: "real-chromance", bio: "Real artists. Metadata shown for reference only." },
  { id: "rar10", name: "Unknown", genre: "Unresolved", coverSeed: "real-unresolved", bio: "Artist could not be confidently identified from the source screenshot." },
];

export const realAlbums: Album[] = [
  { id: "ral1", title: "Dear Travelers of the Universe", artistId: "rar1", year: 2024, coverSeed: "real-brian-cheng", trackIds: [] },
  { id: "ral2", title: "Tamasha", artistId: "rar2", year: 2015, coverSeed: "real-tamasha", trackIds: [] },
  { id: "ral3", title: "KU LO SA - A COLORS SHOW", artistId: "rar3", year: 2023, coverSeed: "real-oxlade", trackIds: [] },
  { id: "ral4", title: "MONTAGEM DESERTICO", artistId: "rar4", year: 2024, coverSeed: "real-fallthox", trackIds: [] },
  { id: "ral5", title: "FUNK MADA", artistId: "rar5", year: 2024, coverSeed: "real-icedmane", trackIds: [] },
  { id: "ral6", title: "ACIDTEKK (Versions)", artistId: "rar6", year: 2024, coverSeed: "real-hellblade", trackIds: [] },
  { id: "ral7", title: "Базовый минимум", artistId: "rar7", year: 2024, coverSeed: "real-sabi", trackIds: [] },
  { id: "ral8", title: "CLEARED", artistId: "rar8", year: 2024, coverSeed: "real-lilithzplug", trackIds: [] },
  { id: "ral9", title: "Wrap Me In Plastic", artistId: "rar9", year: 2023, coverSeed: "real-chromance", trackIds: [] },
  { id: "ral10", title: "Get High", artistId: "rar10", year: 0, coverSeed: "real-unresolved", trackIds: [] },
];

type RealTrackSeed = {
  id: string;
  title: string;
  artistId: string;
  albumId: string;
  duration: number;
  youtubeId: string | null;
  attribution: string | null;
  dateAdded: string;
  dateAddedTimestamp: number;
};

const seeds: RealTrackSeed[] = [
  { id: "rt1", title: "Sunburn", artistId: "rar1", albumId: "ral1", duration: 280, youtubeId: "lSFX1woZhNg", attribution: "Brian Cheng - Topic", dateAdded: "2 days ago", dateAddedTimestamp: Date.UTC(2026, 8, 14) },
  { id: "rt2", title: "Agar Tum Saath Ho", artistId: "rar2", albumId: "ral2", duration: 341, youtubeId: "sK7riqg2mr4", attribution: "T-Series", dateAdded: "2 days ago", dateAddedTimestamp: Date.UTC(2026, 8, 14) },
  { id: "rt3", title: "KU LO SA - A COLORS SHOW", artistId: "rar3", albumId: "ral3", duration: 147, youtubeId: "1pDQjwaH3qk", attribution: "COLORS", dateAdded: "2 days ago", dateAddedTimestamp: Date.UTC(2026, 8, 14) },
  { id: "rt4", title: "MONTAGEM DESERTICO - Slowed", artistId: "rar4", albumId: "ral4", duration: 110, youtubeId: "ubeXG2fAbK4", attribution: "DJ FallThox - Topic", dateAdded: "2 days ago", dateAddedTimestamp: Date.UTC(2026, 8, 14) },
  { id: "rt5", title: "FUNK MADA (ULTRA SLOWED)", artistId: "rar5", albumId: "ral5", duration: 105, youtubeId: "jGJAahkJx9o", attribution: "ICEDMANE - Topic", dateAdded: "3 days ago", dateAddedTimestamp: Date.UTC(2026, 8, 13) },
  { id: "rt6", title: "ACIDTEKK - Super Slowed", artistId: "rar6", albumId: "ral6", duration: 145, youtubeId: "czJ77MNsawU", attribution: "HELLBLADE - Topic", dateAdded: "1 week ago", dateAddedTimestamp: Date.UTC(2026, 8, 9) },
  { id: "rt7", title: "Базовый минимум", artistId: "rar7", albumId: "ral7", duration: 135, youtubeId: "ndHnHIgQxys", attribution: "SABI - Topic", dateAdded: "1 week ago", dateAddedTimestamp: Date.UTC(2026, 8, 9) },
  { id: "rt8", title: "CLEARED - Remix (Slowed)", artistId: "rar8", albumId: "ral8", duration: 167, youtubeId: "8V8B3UxzlvU", attribution: "Lilithzplug - Topic", dateAdded: "1 week ago", dateAddedTimestamp: Date.UTC(2026, 8, 9) },
  { id: "rt9", title: "Wrap Me In Plastic - Slowed Down Version", artistId: "rar9", albumId: "ral9", duration: 147, youtubeId: "vvfBF9bt29g", attribution: "Chromance - Topic", dateAdded: "1 week ago", dateAddedTimestamp: Date.UTC(2026, 8, 9) },
  { id: "rt10", title: "Get High", artistId: "rar10", albumId: "ral10", duration: 231, youtubeId: null, attribution: null, dateAdded: "1 week ago", dateAddedTimestamp: Date.UTC(2026, 8, 9) },
];

export const realTracks: Track[] = seeds.map((s) => ({
  id: s.id,
  title: s.title,
  artistId: s.artistId,
  albumId: s.albumId,
  duration: s.duration,
  trackNumber: 1,
  dateAdded: s.dateAdded,
  dateAddedTimestamp: s.dateAddedTimestamp,
  source: s.youtubeId
    ? { provider: "youtube", id: s.youtubeId, verified: true, attribution: s.attribution ?? undefined }
    : { provider: "youtube", id: "", verified: false },
}));

for (const album of realAlbums) {
  album.trackIds = realTracks.filter((t) => t.albumId === album.id).map((t) => t.id);
}

export const referenceLikedSongsPlaylist: Playlist = {
  id: "reference-liked-songs",
  title: "Reference Liked Songs",
  description: "A real-track showcase reproducing a supplied Liked Songs screenshot, played via YouTube Showcase Mode.",
  coverSeed: "reference-liked-songs",
  trackIds: realTracks.map((t) => t.id),
};

// Track ids seeded into Liked Songs on first load only (see library-store.ts).
// The unresolved "Get High" row is included for display but excluded here so
// it never appears pre-liked with no playable source.
export const REFERENCE_LIKED_TRACK_IDS = realTracks.filter((t) => t.source.verified).map((t) => t.id);
