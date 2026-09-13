"use client";

import Link from "next/link";
import Image from "next/image";
import { Play } from "lucide-react";
import { coverDataUri } from "@/lib/cover";

type Props = {
  href: string;
  title: string;
  subtitle: string;
  coverSeed: string;
  round?: boolean;
  onPlay?: () => void;
};

export function MediaCard({ href, title, subtitle, coverSeed, round, onPlay }: Props) {
  return (
    <Link
      href={href}
      className="group relative flex w-[150px] shrink-0 flex-col gap-2 rounded-[var(--radius-md)] p-3 transition-colors hover:bg-[var(--surface-elevated)] sm:w-[170px]"
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-[var(--radius-sm)] bg-[var(--surface)] shadow-md">
        <Image
          src={coverDataUri(coverSeed)}
          alt=""
          fill
          sizes="170px"
          className={round ? "rounded-full object-cover" : "object-cover"}
          unoptimized
        />
        {onPlay && (
          <button
            type="button"
            aria-label={`Play ${title}`}
            onClick={(e) => {
              e.preventDefault();
              onPlay();
            }}
            className="absolute right-2 bottom-2 flex h-10 w-10 translate-y-2 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] opacity-0 shadow-lg transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100"
          >
            <Play size={18} fill="currentColor" />
          </button>
        )}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-[var(--text-primary)]">{title}</p>
        <p className="truncate text-xs text-[var(--text-secondary)]">{subtitle}</p>
      </div>
    </Link>
  );
}
