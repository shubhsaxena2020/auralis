"use client";

import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function TopBar() {
  const router = useRouter();
  return (
    <div className="sticky top-0 z-10 flex items-center gap-3 bg-[var(--bg)]/85 px-4 py-3 backdrop-blur sm:px-6">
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
      <span className="ml-1 text-lg font-bold tracking-tight text-[var(--text-primary)] md:hidden">Auralis</span>
    </div>
  );
}
