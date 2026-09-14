"use client";

import type { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { MobileNav } from "./MobileNav";
import { PlayerBar } from "./PlayerBar";
import { NowPlayingPanel } from "./NowPlayingPanel";
import { PlayerEngine } from "./PlayerEngine";
import { KeyboardShortcuts } from "./KeyboardShortcuts";
import { PlaybackErrorToast } from "./PlaybackErrorToast";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-dvh flex-col">
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <TopBar />
          <main className="flex-1 overflow-y-auto px-4 pb-[calc(var(--player-height-mobile)+var(--mobile-nav-height)+2rem)] sm:px-6 md:pb-8">
            {children}
          </main>
        </div>
        <NowPlayingPanel />
      </div>
      <PlayerBar />
      <MobileNav />
      <PlayerEngine />
      <KeyboardShortcuts />
      <PlaybackErrorToast />
    </div>
  );
}
