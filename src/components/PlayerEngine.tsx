"use client";

import { useEffect, useRef } from "react";
import { usePlayerStore } from "@/stores/player-store";
import { useLibraryStore } from "@/stores/library-store";
import { synthTrackUrl } from "@/lib/synth-audio";
import { getAlbum, getArtist, getTrack } from "@/lib/demo-data";
import { coverDataUri } from "@/lib/cover";

export function PlayerEngine() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const volume = usePlayerStore((s) => s.volume);
  const muted = usePlayerStore((s) => s.muted);
  const seekRequest = usePlayerStore((s) => s.seekRequest);
  const setProgress = usePlayerStore((s) => s.setProgress);
  const setDuration = usePlayerStore((s) => s.setDuration);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const setError = usePlayerStore((s) => s.setError);
  const clearSeekRequest = usePlayerStore((s) => s.clearSeekRequest);
  const onTrackEnded = usePlayerStore((s) => s.onTrackEnded);
  const pushRecentlyPlayed = useLibraryStore((s) => s.pushRecentlyPlayed);

  useEffect(() => {
    if (!audioRef.current) audioRef.current = new Audio();
    const audio = audioRef.current;
    const onTimeUpdate = () => setProgress(audio.currentTime);
    const onEnded = () => onTrackEnded();
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("ended", onEnded);
    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("ended", onEnded);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrackId) return;
    const track = getTrack(currentTrackId);
    if (!track) return;
    let cancelled = false;
    setDuration(track.duration);
    synthTrackUrl(track.id, track.duration).then((url) => {
      if (cancelled) return;
      audio.src = url;
      audio.currentTime = 0;
      pushRecentlyPlayed(track.id);
      audio.play().catch(() => {
        setError("Playback was blocked. Press play to start audio.");
        setIsPlaying(false);
      });
    });
    if ("mediaSession" in navigator) {
      const artist = getArtist(track.artistId);
      const album = getAlbum(track.albumId);
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: artist?.name ?? "",
        album: album?.title ?? "",
        artwork: [{ src: coverDataUri(album?.coverSeed ?? track.id, 512), sizes: "512x512", type: "image/svg+xml" }],
      });
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTrackId]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrackId) return;
    if (isPlaying) {
      audio.play().catch(() => {
        setError("Playback was blocked. Press play to start audio.");
        setIsPlaying(false);
      });
    } else {
      audio.pause();
    }
  }, [isPlaying, currentTrackId, setError, setIsPlaying]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = muted ? 0 : volume;
  }, [volume, muted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || seekRequest === null) return;
    audio.currentTime = seekRequest;
    clearSeekRequest();
  }, [seekRequest, clearSeekRequest]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const s = usePlayerStore.getState();
    navigator.mediaSession.setActionHandler("play", () => s.togglePlay());
    navigator.mediaSession.setActionHandler("pause", () => s.togglePlay());
    navigator.mediaSession.setActionHandler("previoustrack", () => s.previous());
    navigator.mediaSession.setActionHandler("nexttrack", () => s.next());
    navigator.mediaSession.setActionHandler("seekto", (details) => {
      if (details.seekTime !== undefined) s.seek(details.seekTime);
    });
  }, []);

  return null;
}
