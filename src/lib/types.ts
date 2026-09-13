export type Track = {
  id: string;
  title: string;
  artistId: string;
  albumId: string;
  duration: number; // seconds
  src: string;
  trackNumber: number;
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
