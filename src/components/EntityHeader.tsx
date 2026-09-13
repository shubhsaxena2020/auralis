import Image from "next/image";
import { coverDataUri } from "@/lib/cover";

export function EntityHeader({
  type,
  title,
  subtitle,
  coverSeed,
  round,
  children,
}: {
  type: string;
  title: string;
  subtitle: string;
  coverSeed: string;
  round?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col items-center gap-5 sm:flex-row sm:items-end">
      <div
        className={`relative h-40 w-40 shrink-0 overflow-hidden shadow-2xl sm:h-52 sm:w-52 ${
          round ? "rounded-full" : "rounded-[var(--radius-md)]"
        }`}
      >
        <Image src={coverDataUri(coverSeed, 400)} alt="" fill sizes="208px" className="object-cover" unoptimized />
      </div>
      <div className="flex min-w-0 flex-col items-center gap-2 text-center sm:items-start sm:text-left">
        <span className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">{type}</span>
        <h1 className="text-3xl font-bold tracking-tight break-words sm:text-5xl">{title}</h1>
        <p className="text-sm text-[var(--text-secondary)]">{subtitle}</p>
        {children}
      </div>
    </header>
  );
}
