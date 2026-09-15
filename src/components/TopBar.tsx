"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight, Home, Search, Settings } from "lucide-react";

export function TopBar() {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <div className="sticky top-0 z-10 flex items-center gap-3 bg-[var(--bg)]/85 px-4 py-3 backdrop-blur sm:px-6">
      <Link href="/" className="mr-1 hidden text-lg font-bold tracking-tight text-[var(--text-primary)] md:block">
        Auralis
      </Link>
      <button
        type="button"
        aria-label="Go back"
        onClick={() => router.back()}
        className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:opacity-80"
      >
        <ChevronLeft size={18} />
      </button>
      <button
        type="button"
        aria-label="Go forward"
        onClick={() => router.forward()}
        className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:opacity-80"
      >
        <ChevronRight size={18} />
      </button>
      <span className="text-lg font-bold tracking-tight text-[var(--text-primary)] md:hidden">Auralis</span>

      <Link
        href="/"
        aria-label="Home"
        className={`ml-2 hidden h-9 w-9 shrink-0 items-center justify-center rounded-full md:flex ${
          pathname === "/" ? "bg-[var(--text-primary)] text-[var(--bg)]" : "bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:opacity-80"
        }`}
      >
        <Home size={18} />
      </Link>

      {pathname !== "/search" && (
        <Link
          href="/search"
          className="ml-1 hidden max-w-md flex-1 items-center gap-2 rounded-full bg-[var(--surface-elevated)] px-4 py-2 text-sm text-[var(--text-muted)] hover:bg-[var(--border)] md:flex"
        >
          <Search size={16} />
          What do you want to play?
        </Link>
      )}

      <div className="ml-auto flex items-center gap-2">
        <Link
          href="/settings"
          aria-label="Settings"
          className={`hidden h-9 w-9 items-center justify-center rounded-full md:flex ${
            pathname === "/settings" ? "bg-[var(--text-primary)] text-[var(--bg)]" : "bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:opacity-80"
          }`}
        >
          <Settings size={18} />
        </Link>
      </div>
    </div>
  );
}
