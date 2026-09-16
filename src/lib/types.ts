export type TrackSourceProvider = "demo" | "youtube" | "spotify";

// Every track carries exactly one playback source. `verified` means a human
// (or an automated check) confirmed the source id actually resolves to this
// title/artist and embeds successfully — an unverified real-track id must
// never be marked playable.
export type TrackSource = {
  provider: TrackSourceProvider;
  id: string; // demo: the track's own id; youtube: video id; spotify: track uri
  verified: boolean;
  attribution?: string; // e.g. uploading channel, for on-screen credit
};

export type Track = {
  id: string;
  title: string;
  artistId: string;
  albumId: string;
  duration: number; // seconds
  trackNumber: number;
  source: TrackSource;
  dateAdded?: string; // seeded display string for showcase rows, e.g. "2 days ago"
  dateAddedTimestamp?: number; // sortable counterpart to dateAdded
};

export type Album = {
  id: string;
  title: string;
  artistId: string;
  year: number;
  coverSeed: string;
  trackIds: string[];
};

export type Artist = {
  id: string;
  name: string;
  bio: string;
  coverSeed: string;
  genre: string;
};

export type Playlist = {
  id: string;
  title: string;
  description: string;
  coverSeed: string;
  trackIds: string[];
  editable?: boolean;
  ownerId?: string;
};

export type Category = {
  id: string;
  title: string;
  coverSeed: string;
  playlistIds: string[];
};

export type RepeatMode = "off" | "context" | "one";

export type QueueSourceContext = {
  type: "playlist" | "album" | "artist" | "liked" | "search" | "none";
  id: string;
};

// What a given playback source actually allows. The UI reads this instead of
// assuming every control works everywhere — e.g. YouTube Showcase Mode
// requires a visible player while its volume is delegated to the official
// IFrame Player API.
export type PlaybackCapabilities = {
  canSeek: boolean;
  canSetVolume: boolean;
  requiresVisiblePlayer: boolean;
  externalAttributionRequired: boolean;
};

export const CAPABILITIES: Record<TrackSourceProvider, PlaybackCapabilities> = {
  demo: { canSeek: true, canSetVolume: true, requiresVisiblePlayer: false, externalAttributionRequired: false },
  youtube: { canSeek: true, canSetVolume: true, requiresVisiblePlayer: true, externalAttributionRequired: true },
  spotify: { canSeek: true, canSetVolume: true, requiresVisiblePlayer: false, externalAttributionRequired: true },
};
