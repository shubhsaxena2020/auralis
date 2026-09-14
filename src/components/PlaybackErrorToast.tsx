"use client";

import { X } from "lucide-react";
import { usePlayerStore } from "@/stores/player-store";

// The store already sets a clear message when autoplay is blocked or a track
// fails to synthesize (see PlayerEngine); until now nothing ever rendered it,
// so the user saw the Play button silently flip back with no explanation.
export function PlaybackErrorToast() {
  const error = usePlayerStore((s) => s.error);
  const setError = usePlayerStore((s) => s.setError);

  if (!error) return null;

  return (
    <div
      role="alert"
      className="fixed inset-x-4 z-50 mx-auto flex max-w-sm items-center gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)] px-4 py-3 text-sm shadow-xl bottom-[calc(var(--player-height-mobile)+var(--mobile-nav-height)+1rem)] md:bottom-[calc(var(--player-height)+1rem)]"
    >
      <p className="flex-1 text-[var(--text-primary)]">{error}</p>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => setError(null)}
        className="-m-1 p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <X size={16} />
      </button>
    </div>
  );
}
