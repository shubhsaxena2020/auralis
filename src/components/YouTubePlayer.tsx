"use client";

import { useEffect, useRef } from "react";
import { usePlayerStore } from "@/stores/player-store";
import { useLibraryStore } from "@/stores/library-store";
import { loadYouTubeIframeApi } from "@/lib/youtube-api";

// Owns the single official YouTube IFrame Player instance. Only ever
// rendered when the current track's source is YouTube, and only one of
// this component or PlayerEngine's <audio> element is ever the active
// producer of sound — each checks the current track's provider before
// acting, so they never run concurrently.
export function YouTubePlayer({ videoId }: { videoId: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YT.Player | null>(null);
  const readyRef = useRef(false);
  const generationRef = useRef(0);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const volume = usePlayerStore((s) => s.volume);
  const muted = usePlayerStore((s) => s.muted);
  const seekRequest = usePlayerStore((s) => s.seekRequest);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const setProgress = usePlayerStore((s) => s.setProgress);
  const setDuration = usePlayerStore((s) => s.setDuration);
  const setError = usePlayerStore((s) => s.setError);
  const clearSeekRequest = usePlayerStore((s) => s.clearSeekRequest);
  const onTrackEnded = usePlayerStore((s) => s.onTrackEnded);
  const pushRecentlyPlayed = useLibraryStore((s) => s.pushRecentlyPlayed);

  // Create/replace the player whenever the video id changes.
  useEffect(() => {
    if (!containerRef.current) return;
    const myGen = ++generationRef.current;
    readyRef.current = false;
    let cancelled = false;

    loadYouTubeIframeApi().then((YTNamespace) => {
      if (cancelled || generationRef.current !== myGen || !containerRef.current) return;
      playerRef.current?.destroy();
      playerRef.current = new YTNamespace.Player(containerRef.current, {
        videoId,
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
        events: {
          onReady: () => {
            if (generationRef.current !== myGen) return;
            readyRef.current = true;
            const duration = playerRef.current?.getDuration() ?? 0;
            if (duration > 0) setDuration(duration);
            const player = playerRef.current;
            if (player) {
              const playerState = usePlayerStore.getState();
              player.setVolume(Math.round((playerState.muted ? 0 : playerState.volume) * 100));
              if (playerState.muted || playerState.volume === 0) player.mute();
              else player.unMute();
            }
            const activeTrackId = usePlayerStore.getState().currentTrackId;
            if (activeTrackId) pushRecentlyPlayed(activeTrackId);
            if (usePlayerStore.getState().isPlaying) {
              playerRef.current?.playVideo();
            }
          },
          onStateChange: (e: YT.OnStateChangeEvent) => {
            if (generationRef.current !== myGen) return;
            // 0 = ended, 1 = playing, 2 = paused
            if (e.data === 1) setIsPlaying(true);
            else if (e.data === 2) setIsPlaying(false);
            else if (e.data === 0) {
              const trackIdBeforeAdvance = usePlayerStore.getState().currentTrackId;
              onTrackEnded();
              const after = usePlayerStore.getState();
              // Repeat-context (or repeat-one, though that's also handled
              // below) with a single-track queue resolves back to the same
              // id — the videoId effect never reruns, so nothing else would
              // tell this same player to play again.
              if (after.currentTrackId === trackIdBeforeAdvance && after.isPlaying) {
                playerRef.current?.seekTo(0, true);
                playerRef.current?.playVideo();
              }
            }
          },
          onError: () => {
            if (generationRef.current !== myGen) return;
            setError("This source can't be played here. Try another track, or open it on YouTube.");
            setIsPlaying(false);
          },
        },
      });
    }).catch(() => {
      if (cancelled || generationRef.current !== myGen) return;
      setError("This source can't be played here. Try another track, or open it on YouTube.");
      setIsPlaying(false);
    });

    return () => {
      cancelled = true;
      // Bump the generation *before* destroying so any YouTube callback
      // already queued (onReady/onStateChange/onError firing after this
      // component has unmounted) fails the `generationRef.current !== myGen`
      // check instead of writing to the shared store on a dead player.
      // eslint-disable-next-line react-hooks/exhaustive-deps -- generationRef is a plain counter, not a DOM node ref; this pattern is intentional and safe.
      generationRef.current++;
      readyRef.current = false;
      playerRef.current?.destroy();
      playerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  // Poll progress — the IFrame API has no timeupdate event.
  useEffect(() => {
    const id = setInterval(() => {
      if (!readyRef.current || !playerRef.current) return;
      const t = playerRef.current.getCurrentTime?.();
      if (typeof t === "number") setProgress(t);
    }, 500);
    return () => clearInterval(id);
  }, [setProgress]);

  useEffect(() => {
    if (!readyRef.current || !playerRef.current) return;
    if (isPlaying) playerRef.current.playVideo();
    else playerRef.current.pauseVideo();
  }, [isPlaying]);

  useEffect(() => {
    if (!readyRef.current || !playerRef.current) return;
    playerRef.current.setVolume(Math.round((muted ? 0 : volume) * 100));
    if (muted || volume === 0) playerRef.current.mute();
    else playerRef.current.unMute();
  }, [muted, volume]);

  useEffect(() => {
    if (seekRequest === null || !readyRef.current || !playerRef.current) return;
    playerRef.current.seekTo(seekRequest, true);
    clearSeekRequest();
  }, [seekRequest, clearSeekRequest]);

  return (
    <div className="aspect-video w-full overflow-hidden rounded-[var(--radius-md)] bg-black" style={{ minWidth: 200, minHeight: 200 }}>
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}

// Called before anything that would hide the visible player (closing the
// panel, navigating away on mobile) — playback must stop, never continue
// silently behind the scenes.
export function pauseIfYouTube(isYouTubeActive: boolean) {
  if (isYouTubeActive) usePlayerStore.getState().setIsPlaying(false);
}
