import type { ReactNode } from "react";

export function HorizontalShelf({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="px-1 text-xl font-semibold tracking-tight text-[var(--text-primary)]">{title}</h2>
      <div className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1 pb-1">{children}</div>
    </section>
  );
}
