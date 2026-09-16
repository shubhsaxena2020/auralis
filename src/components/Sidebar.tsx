"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, Home, Library, ListMusic, Plus, Search, Settings } from "lucide-react";
import { demoPlaylists } from "@/lib/demo-data";
import { useLibraryStore } from "@/stores/library-store";
import { useLibraryHydrated } from "@/lib/use-library-hydrated";

const NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/search", label: "Search", icon: Search },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useLibraryHydrated();
  const userPlaylists = useLibraryStore((s) => s.userPlaylists);
  const createPlaylist = useLibraryStore((s) => s.createPlaylist);

  const visibleUserPlaylists = hydrated ? userPlaylists : [];

  function createAndOpenPlaylist() {
    const nextNumber = visibleUserPlaylists.length + 1;
    const id = createPlaylist(`My Playlist #${nextNumber}`);
    router.push(`/playlist/${id}`);
  }

  return (
    <aside
      className="hidden shrink-0 flex-col gap-2 border-r border-[var(--border)] bg-[var(--bg)] p-2 md:flex"
      style={{ width: "var(--sidebar-width)" }}
      aria-label="Main navigation"
    >
      <div className="flex flex-col gap-1 rounded-[var(--radius-md)] bg-[var(--surface)] p-2">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={`flex items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium transition-colors ${
              pathname === href
                ? "text-[var(--text-primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Icon size={20} /> {label}
          </Link>
        ))}
        <Link
          href="/settings"
          className={`flex items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium transition-colors ${
            pathname === "/settings" ? "text-[var(--text-primary)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <Settings size={20} /> About &amp; Settings
        </Link>
      </div>

      <div className="flex flex-1 flex-col gap-2 overflow-hidden rounded-[var(--radius-md)] bg-[var(--surface)] p-2">
        <div className="flex items-center justify-between px-2 pt-1">
          <Link href="/library" className="flex items-center gap-2 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            <Library size={20} /> Your Library
          </Link>
          <button
            type="button"
            aria-label="Create playlist"
            onClick={createAndOpenPlaylist}
            className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
          >
            <Plus size={18} />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-1 pb-2">
          <Link
            href="/collection/tracks"
            className="flex items-center gap-3 rounded-[var(--radius-sm)] px-2 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] bg-gradient-to-br from-[var(--accent)] to-[#1a5c3a]">
              <Heart size={16} fill="white" color="white" />
            </span>
            Liked Songs
          </Link>
          <Link
            href="/collection/songs"
            className="flex items-center gap-3 rounded-[var(--radius-sm)] px-2 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] bg-[var(--surface-elevated)]">
              <ListMusic size={16} />
            </span>
            All Songs
          </Link>
          {visibleUserPlaylists.map((p) => (
            <Link
              key={p.id}
              href={`/playlist/${p.id}`}
              className="flex items-center gap-3 rounded-[var(--radius-sm)] px-2 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] bg-[var(--surface-elevated)]">
                <ListMusic size={16} />
              </span>
              <span className="truncate">{p.title}</span>
            </Link>
          ))}
          <details className="mt-3 border-t border-[var(--border)] pt-2">
            <summary className="cursor-pointer px-2 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)] hover:text-[var(--text-primary)]">
              Auralis Originals
            </summary>
            <div className="mt-1 flex flex-col gap-0.5">
              {demoPlaylists.map((p) => (
                <Link
                  key={p.id}
                  href={`/playlist/${p.id}`}
                  className="flex items-center gap-3 rounded-[var(--radius-sm)] px-2 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] bg-[var(--surface-elevated)]">
                    <ListMusic size={16} />
                  </span>
                  <span className="truncate">{p.title}</span>
                </Link>
              ))}
            </div>
          </details>
        </nav>
      </div>
    </aside>
  );
}
