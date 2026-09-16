import type { Album, Artist, Category, Playlist, Track } from "./types";
import { realArtists, realAlbums, realTracks } from "./real-tracks";

// Original fictional catalog. No real artist, album, or track names are used.

const demoArtists: Artist[] = [
  { id: "ar1", name: "Marlow Vance", genre: "Indie Folk", coverSeed: "artist-marlow", bio: "Marlow Vance writes quiet, string-led songs recorded mostly in a converted barn upstate. Three albums in, the songwriting keeps getting sparser and better." },
  { id: "ar2", name: "Nine Rivers", genre: "Electronic", coverSeed: "artist-nine-rivers", bio: "A studio project built around modular synths and long-form builds. Nine Rivers records tend to reward headphones and patience." },
  { id: "ar3", name: "Coral Static", genre: "Dream Pop", coverSeed: "artist-coral-static", bio: "Coral Static layers reverb-drenched guitars over motorik drums. Their live shows are notoriously loud." },
  { id: "ar4", name: "Delta Kin", genre: "R&B", coverSeed: "artist-delta-kin", bio: "A vocal trio out of the same neighborhood, singing tight harmonies over minimal, bass-forward production." },
  { id: "ar5", name: "Anaya Reyes", genre: "Bollywood Pop", coverSeed: "artist-anaya-reyes", bio: "Anaya Reyes blends classical Hindustani vocal training with modern pop production, a fixture of the current Bollywood-adjacent scene." },
  { id: "ar6", name: "The Salt Line", genre: "Rock", coverSeed: "artist-salt-line", bio: "Four-piece guitar band favoring economy over solos. Their sound has aged from garage snarl into something more measured." },
  { id: "ar7", name: "Ishaan Bhatt", genre: "Bhojpuri Folk", coverSeed: "artist-ishaan-bhatt", bio: "Ishaan Bhatt updates traditional Bhojpuri folk melodies with contemporary arrangements, keeping the dholak but adding synth bass." },
  { id: "ar8", name: "Glass Radio", genre: "Synthwave", coverSeed: "artist-glass-radio", bio: "Glass Radio makes widescreen, nostalgic synth music built for driving at night." },
];

function tracksForAlbum(albumId: string, artistId: string, titles: string[], baseDur: number, year: number): Track[] {
  return titles.map((title, i) => {
    const id = `${albumId}-t${i + 1}`;
    return {
      id,
      title,
      artistId,
      albumId,
      duration: baseDur + ((i * 17) % 60) - 20,
      trackNumber: i + 1,
      source: { provider: "demo", id, verified: true },
      dateAdded: "Auralis original",
      dateAddedTimestamp: Date.UTC(year, 0, i + 1),
    };
  });
}

const demoAlbums: Album[] = [
  { id: "al1", title: "Low Water", artistId: "ar1", year: 2024, coverSeed: "album-low-water", trackIds: [] },
  { id: "al2", title: "Wire & Bone", artistId: "ar1", year: 2022, coverSeed: "album-wire-bone", trackIds: [] },
  { id: "al3", title: "Cascade Theory", artistId: "ar2", year: 2025, coverSeed: "album-cascade-theory", trackIds: [] },
  { id: "al4", title: "Halflight", artistId: "ar3", year: 2023, coverSeed: "album-halflight", trackIds: [] },
  { id: "al5", title: "Corner Store", artistId: "ar4", year: 2024, coverSeed: "album-corner-store", trackIds: [] },
  { id: "al6", title: "Zaroori Baatein", artistId: "ar5", year: 2025, coverSeed: "album-zaroori-baatein", trackIds: [] },
  { id: "al7", title: "Rust Belt Hymns", artistId: "ar6", year: 2021, coverSeed: "album-rust-belt-hymns", trackIds: [] },
  { id: "al8", title: "Gaon Ki Dhun", artistId: "ar7", year: 2024, coverSeed: "album-gaon-ki-dhun", trackIds: [] },
  { id: "al9", title: "Nightdrive Forever", artistId: "ar8", year: 2023, coverSeed: "album-nightdrive-forever", trackIds: [] },
];

const albumTrackTitles: Record<string, string[]> = {
  al1: ["Low Water", "Ferry Line", "Every Other House", "Cold Frame", "Barn Light"],
  al2: ["Wire & Bone", "Split Rail", "Two Winters", "Salt Marsh"],
  al3: ["Cascade Theory", "Drift Cipher", "Slow Static", "Recede", "Half Life", "Cascade Theory (Reprise)"],
  al4: ["Halflight", "Sea Glass", "Undertow", "Paper Moon", "Afterimage"],
  al5: ["Corner Store", "Late Shift", "Keep It Close", "Two AM"],
  al6: ["Zaroori Baatein", "Baarish Ke Baad", "Shehar Ki Raatein", "Dil Ka Rasta"],
  al7: ["Rust Belt Hymns", "Iron & Ash", "Long Haul", "Tin Roof", "Home Line"],
  al8: ["Gaon Ki Dhun", "Mitti Ki Khushboo", "Mela", "Chaupal"],
  al9: ["Nightdrive Forever", "Neon Coast", "Rearview", "Static Horizon", "Last Exit"],
};

const demoTracks: Track[] = demoAlbums.flatMap((a) => {
  const list = tracksForAlbum(a.id, a.artistId, albumTrackTitles[a.id], 195, a.year);
  a.trackIds = list.map((t) => t.id);
  return list;
});

export const demoPlaylists: Playlist[] = [
  { id: "pl1", title: "Focus", description: "Steady, low-key tracks for deep work.", coverSeed: "pl-focus", trackIds: ["al1-t1", "al3-t3", "al4-t4", "al2-t3", "al9-t3"] },
  { id: "pl2", title: "Workout", description: "Higher-tempo tracks to keep moving.", coverSeed: "pl-workout", trackIds: ["al9-t1", "al7-t1", "al6-t1", "al5-t1", "al8-t2"] },
  { id: "pl3", title: "Chill", description: "Wind down with these.", coverSeed: "pl-chill", trackIds: ["al4-t1", "al1-t5", "al3-t4", "al2-t4"] },
  { id: "pl4", title: "Bollywood Nights", description: "Anaya Reyes and friends.", coverSeed: "pl-bollywood", trackIds: ["al6-t1", "al6-t2", "al6-t3", "al6-t4"] },
  { id: "pl5", title: "Indie Mornings", description: "Folk and dream pop to start the day.", coverSeed: "pl-indie-mornings", trackIds: ["al1-t1", "al2-t1", "al4-t2", "al1-t3"] },
  { id: "pl6", title: "90s Throwback", description: "Guitar music that sounds like it, anyway.", coverSeed: "pl-throwback", trackIds: ["al7-t1", "al7-t2", "al7-t3", "al7-t4"] },
  { id: "pl7", title: "Bhojpuri Roots", description: "Ishaan Bhatt's folk revival.", coverSeed: "pl-bhojpuri", trackIds: ["al8-t1", "al8-t2", "al8-t3", "al8-t4"] },
];

export const artists: Artist[] = [...demoArtists, ...realArtists];
export const albums: Album[] = [...demoAlbums, ...realAlbums];
export const tracks: Track[] = [...demoTracks, ...realTracks];
// The reference snapshot remains data-owned for direct-route compatibility,
// but it is intentionally not part of the advertised playlist catalog.
export const playlists: Playlist[] = [...demoPlaylists];

export const categories: Category[] = [
  { id: "cat1", title: "Focus", coverSeed: "cat-focus", playlistIds: ["pl1"] },
  { id: "cat2", title: "Workout", coverSeed: "cat-workout", playlistIds: ["pl2"] },
  { id: "cat3", title: "Chill", coverSeed: "cat-chill", playlistIds: ["pl3"] },
  { id: "cat4", title: "Bollywood", coverSeed: "cat-bollywood", playlistIds: ["pl4"] },
  { id: "cat5", title: "Indie", coverSeed: "cat-indie", playlistIds: ["pl5"] },
  { id: "cat6", title: "90s", coverSeed: "cat-90s", playlistIds: ["pl6"] },
  { id: "cat7", title: "Bhojpuri", coverSeed: "cat-bhojpuri", playlistIds: ["pl7"] },
];

export function getTrack(id: string) {
  return tracks.find((t) => t.id === id);
}
export function getAlbum(id: string) {
  return albums.find((a) => a.id === id);
}
export function getArtist(id: string) {
  return artists.find((a) => a.id === id);
}
export function getPlaylist(id: string) {
  return playlists.find((p) => p.id === id);
}
export function artistAlbums(artistId: string) {
  return albums.filter((a) => a.artistId === artistId);
}
export function artistTopTracks(artistId: string, limit = 5) {
  return tracks.filter((t) => t.artistId === artistId).slice(0, limit);
}

const CYRILLIC_TO_LATIN: Record<string, string> = {
  А: "A", Б: "B", В: "V", Г: "G", Д: "D", Е: "E", Ё: "E", Ж: "Zh", З: "Z", И: "I", Й: "I", К: "K", Л: "L", М: "M",
  Н: "N", О: "O", П: "P", Р: "R", С: "S", Т: "T", У: "U", Ф: "F", Х: "Kh", Ц: "Ts", Ч: "Ch", Ш: "Sh", Щ: "Shch",
  Ъ: "", Ы: "Y", Ь: "", Э: "E", Ю: "Yu", Я: "Ya",
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "i", к: "k", л: "l", м: "m",
  н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch",
  ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
};

export function normalizeSearchText(value: string) {
  return [...value.normalize("NFKD")]
    .map((character) => CYRILLIC_TO_LATIN[character] ?? character)
    .join("")
    .replace(/\p{Mark}/gu, "")
    .toLocaleLowerCase()
    .trim();
}

export function searchAll(query: string) {
  const q = normalizeSearchText(query);
  if (!q) return { tracks: [], albums: [], artists: [], playlists: [] };
  return {
    tracks: tracks.filter((t) => normalizeSearchText(t.title).includes(q) || normalizeSearchText(getArtist(t.artistId)?.name ?? "").includes(q)),
    albums: albums.filter((a) => normalizeSearchText(a.title).includes(q) || normalizeSearchText(getArtist(a.artistId)?.name ?? "").includes(q)),
    artists: artists.filter((a) => normalizeSearchText(a.name).includes(q)),
    playlists: playlists.filter((p) => normalizeSearchText(p.title).includes(q)),
  };
}
