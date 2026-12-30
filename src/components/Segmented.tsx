import Link from "next/link";
import type { ReactNode } from "react";

export interface SegmentOption {
  key: string;
  href: string;
  label: ReactNode;
  current: boolean;
  /** Nicht wählbar (z. B. Sortierung nach Entfernung ohne Startpunkt). */
  disabled?: boolean;
  title?: string;
}

/** Umschalter aus Links – jede Variante ist eine eigene URL. */
export function SegmentedLinks({ label, options }: { label: string; options: SegmentOption[] }) {
  return (
    <nav aria-label={label} className="flex rounded-full border border-line p-0.5 text-sm">
      {options.map((option) => (
        <Link
          key={option.key}
          href={option.href}
          aria-current={option.current ? "true" : undefined}
          aria-disabled={option.disabled || undefined}
          title={option.title}
          className="flex items-center gap-1.5 rounded-full px-3 py-1 whitespace-nowrap text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent aria-disabled:pointer-events-none aria-disabled:opacity-50 aria-[current=true]:bg-selected aria-[current=true]:font-semibold aria-[current=true]:text-court-line"
        >
          {option.label}
        </Link>
      ))}
    </nav>
  );
}
