"use client";

import { useEffect, useRef } from "react";
import { usePlayerStore } from "@/stores/player-store";
import { useLibraryStore } from "@/stores/library-store";
import { releaseUnusedTracks, synthTrackUrl, trackCacheKey } from "@/lib/synth-audio";
import { getAlbum, getArtist, getTrack } from "@/lib/demo-data";
import { coverDataUri } from "@/lib/cover";

export function PlayerEngine() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  // Tracks which track id the <audio> element's `src` actually corresponds
  // to right now. Synthesis is async, so between selecting a track and its
  // URL becoming ready, this stays behind currentTrackId — the play/pause
  // effect uses that gap to avoid firing a stale play() at the old/empty
  // source instead of racing the track-load effect for the same call.
  const loadedTrackIdRef = useRef<string | null>(null);
  // Bumped every time a new track starts loading. Every play() attempt
  // captures the generation it belongs to; if a *newer* attempt has already
  // started by the time an old one's promise settles, the old one's
  // rejection is stale and must not touch global state (it would otherwise
  // pause a track that has since started playing correctly).
  const generationRef = useRef(0);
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
  const setNowPlayingOpen = usePlayerStore((s) => s.setNowPlayingOpen);
  const pushRecentlyPlayed = useLibraryStore((s) => s.pushRecentlyPlayed);

  // A YouTube track requires a genuinely visible player — the Now Playing
  // panel is where it lives, so it must open automatically rather than
  // silently trying to play a hidden/nonexistent embed.
  useEffect(() => {
    if (!currentTrackId) return;
    const track = getTrack(currentTrackId);
    if (track?.source.provider === "youtube") setNowPlayingOpen(true);
  }, [currentTrackId, setNowPlayingOpen]);

  useEffect(() => {
    if (!audioRef.current) audioRef.current = new Audio();
    const audio = audioRef.current;
    const onTimeUpdate = () => setProgress(audio.currentTime);
    const restart = () => {
      audio.currentTime = 0;
      setProgress(0);
      const myGen = generationRef.current;
      audio.play().catch(() => {
        if (generationRef.current !== myGen) return;
        setError("Playback was blocked. Press play to start audio.");
        setIsPlaying(false);
      });
    };
    const onEnded = () => {
      // Repeat-one restarts the same <audio> element directly: currentTrackId
      // and isPlaying are both unchanged, so nothing else would tell the
      // element to play again.
      if (usePlayerStore.getState().repeatMode === "one") {
        restart();
        return;
      }
      const trackIdBeforeAdvance = usePlayerStore.getState().currentTrackId;
      onTrackEnded();
      const after = usePlayerStore.getState();
      // Repeat-context with a single-track queue resolves back to the same
      // id, so the currentTrackId effect below never reruns to restart it.
      // Reaching the end with repeat off also leaves currentTrackId
      // unchanged (the last track stays selected) but sets isPlaying false —
      // that case must NOT restart, so both conditions are required.
      if (after.currentTrackId === trackIdBeforeAdvance && after.isPlaying) {
        restart();
      }
    };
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
    if (track.source.provider !== "demo") {
      // A non-demo track (e.g. YouTube) is active — this engine's <audio>
      // element must stay silent. YouTubePlayer.tsx drives playback instead;
      // exactly one of the two is ever the active sound source. Bumping the
      // generation here too invalidates any demo play() promise still
      // pending from before this switch — otherwise its eventual rejection
      // would still match the "current" generation and could flip the
      // store's isPlaying back to false after YouTube has already started.
      audio.pause();
      loadedTrackIdRef.current = null;
      generationRef.current++;
      return;
    }
    let cancelled = false;
    loadedTrackIdRef.current = null;
    const myGen = ++generationRef.current;
    setDuration(track.duration);
    releaseUnusedTracks(trackCacheKey(track.id, track.duration));
    synthTrackUrl(track.id, track.duration)
      .then((url) => {
        if (cancelled) return;
        audio.src = url;
        audio.currentTime = 0;
        loadedTrackIdRef.current = track.id;
        pushRecentlyPlayed(track.id);
        // The user may have paused (or skipped away) while synthesis was
        // still rendering; only auto-play if we're still meant to be playing.
        if (usePlayerStore.getState().isPlaying) {
          audio.play().catch(() => {
            if (generationRef.current !== myGen) return;
            setError("Playback was blocked. Press play to start audio.");
            setIsPlaying(false);
          });
        }
      })
      .catch(() => {
        if (cancelled) return;
        setError("This track couldn't be generated. Try another one.");
        setIsPlaying(false);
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
    if (getTrack(currentTrackId)?.source.provider !== "demo") {
      audio.pause();
      return;
    }
    if (isPlaying) {
      // While a newly-selected track is still being synthesized, its own
      // load effect owns the first play() call (guarded on isPlaying at the
      // moment the URL resolves). Calling play() here too — before src is
      // even assigned — used to race that call and could pause a track that
      // had only just started loading. This effect now only resumes a track
      // that has already finished loading (e.g. a plain pause/resume toggle).
      if (loadedTrackIdRef.current === currentTrackId) {
        const myGen = generationRef.current;
        audio.play().catch(() => {
          if (generationRef.current !== myGen) return;
          setError("Playback was blocked. Press play to start audio.");
          setIsPlaying(false);
        });
      }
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
    if (currentTrackId && getTrack(currentTrackId)?.source.provider !== "demo") return;
    audio.currentTime = seekRequest;
    clearSeekRequest();
  }, [seekRequest, clearSeekRequest, currentTrackId]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const s = usePlayerStore.getState();
    // play/pause must be idempotent — an OS transport control asserts a
    // target state, it doesn't ask to flip whatever state we're currently in.
    navigator.mediaSession.setActionHandler("play", () => s.setIsPlaying(true));
    navigator.mediaSession.setActionHandler("pause", () => s.setIsPlaying(false));
    navigator.mediaSession.setActionHandler("previoustrack", () => s.previous());
    navigator.mediaSession.setActionHandler("nexttrack", () => s.next());
    navigator.mediaSession.setActionHandler("seekto", (details) => {
      if (details.seekTime !== undefined) s.seek(details.seekTime);
    });
    return () => {
      navigator.mediaSession.setActionHandler("play", null);
      navigator.mediaSession.setActionHandler("pause", null);
      navigator.mediaSession.setActionHandler("previoustrack", null);
      navigator.mediaSession.setActionHandler("nexttrack", null);
      navigator.mediaSession.setActionHandler("seekto", null);
    };
  }, []);

  return null;
}
