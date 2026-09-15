import { useEffect, useState } from "react";

// Matches Tailwind's `md` breakpoint. Used only to decide which single
// Now Playing layout to *mount* — CSS `hidden md:flex` alone only hides an
// element, it doesn't unmount it, which let both the desktop and mobile
// branches render their own YouTubePlayer/YT.Player at once.
export function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    const update = () => setIsDesktop(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return isDesktop;
}
