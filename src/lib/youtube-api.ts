// Thin loader for the official YouTube IFrame Player API. Loaded once and
// shared — see https://developers.google.com/youtube/iframe_api_reference.
// No extraction, scraping, or unofficial endpoints are used anywhere here.

declare global {
  interface Window {
    YT?: typeof YT;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<typeof YT> | null = null;

export function loadYouTubeIframeApi(): Promise<typeof YT> {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;

  apiPromise = new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve(window.YT!);
    };
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://www.youtube.com/iframe_api"]');
    const script = existing ?? document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.addEventListener("error", () => {
      // A blocked/offline/failed script load would otherwise leave this
      // promise pending forever — the caller would set isPlaying:true and
      // never hear back, with no visible error and no way to recover short
      // of a page reload. Resetting apiPromise lets a later retry actually
      // attempt the load again instead of reusing a dead promise.
      apiPromise = null;
      reject(new Error("YouTube IFrame API failed to load"));
    });
    if (!existing) document.head.appendChild(script);
  });
  return apiPromise;
}
