"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { usePlayerStore } from "@/stores/player-store";

const SHORTCUTS = [
  ["Space", "Play / pause"],
  ["← / →", "Seek 5 seconds"],
  ["M", "Mute / unmute"],
  ["Ctrl/Cmd + K", "Focus search"],
  ["Esc", "Close panels"],
  ["?", "Toggle this help"],
];

export function KeyboardShortcuts() {
  const router = useRouter();
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      // Any focused native interactive control gets first claim on Space/
      // arrow keys (its own click/scroll behavior), not our global shortcuts.
      const interactiveTags = ["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"];
      const interactiveRole = ["button", "link", "menuitem", "menu", "tab", "slider"].includes(
        target.getAttribute("role") ?? ""
      );
      const typing = interactiveTags.includes(target.tagName) || interactiveRole || target.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        router.push("/search");
        return;
      }
      if (e.key === "Escape") {
        const s = usePlayerStore.getState();
        s.setNowPlayingOpen(false);
        s.setQueueOpen(false);
        setHelpOpen(false);
        return;
      }
      if (typing) return;

      const s = usePlayerStore.getState();
      if (e.key === " ") {
        e.preventDefault();
        s.togglePlay();
      } else if (e.key === "ArrowLeft") {
        s.seek(Math.max(0, s.progress - 5));
      } else if (e.key === "ArrowRight") {
        s.seek(Math.min(s.duration, s.progress + 5));
      } else if (e.key.toLowerCase() === "m") {
        s.toggleMute();
      } else if (e.key === "?") {
        setHelpOpen((v) => !v);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  if (!helpOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts">
      <div className="w-full max-w-sm rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-elevated)] p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Keyboard shortcuts</h2>
          <button type="button" aria-label="Close" onClick={() => setHelpOpen(false)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            <X size={18} />
          </button>
        </div>
        <ul className="flex flex-col gap-2">
          {SHORTCUTS.map(([key, desc]) => (
            <li key={key} className="flex items-center justify-between text-sm">
              <span className="text-[var(--text-secondary)]">{desc}</span>
              <kbd className="rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-xs text-[var(--text-primary)]">{key}</kbd>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
