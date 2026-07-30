import type { ReactNode } from "react";

export function Badge({ children }: { children: ReactNode }) {
  return <span className="inline-flex border border-[var(--border)] px-2 py-1 text-xs uppercase tracking-wide text-[var(--success)]">{children}</span>;
}
