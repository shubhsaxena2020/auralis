import { useEffect, useState } from "react";

// The library store reads from localStorage, which isn't available during
// SSR, so the server-rendered HTML and the client's first render must both
// treat it as "not hydrated yet" to avoid a mismatch, then flip once mounted.
export function useLibraryHydrated() {
  const [hydrated, setHydrated] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- bridges to localStorage, an external system unavailable during SSR
  useEffect(() => setHydrated(true), []);
  return hydrated;
}
