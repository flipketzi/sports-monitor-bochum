import Link from "next/link";
import type { ReactNode } from "react";
import { BallArt, CourtArt } from "./art";

export const NAV_LINKS = [
  { href: "/", label: "Tag" },
  { href: "/woche", label: "Woche" },
  { href: "/status", label: "Status" },
] as const;

export type NavTarget = (typeof NAV_LINKS)[number]["href"];

/** Hauptnavigation; `current` markiert die aktive Seite. */
export function SiteNav({ current }: { current?: NavTarget | undefined }) {
  return (
    <nav aria-label="Ansichten" className="flex gap-1 text-sm">
      {NAV_LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={link.href === current ? "page" : undefined}
          className="rounded-full px-3 py-1.5 text-court-line/80 hover:bg-court-line/10 hover:text-court-line focus-visible:outline-2 focus-visible:outline-ball aria-[current=page]:bg-court-line/15 aria-[current=page]:font-semibold aria-[current=page]:text-court-line"
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

interface SiteHeaderProps {
  title: string;
  subtitle?: ReactNode;
  /** Aktive Hauptansicht; fehlt auf Unterseiten wie der Vereinsseite. */
  current?: NavTarget;
  /** Bild links neben dem Titel, z. B. Vereinslogo. */
  image?: ReactNode;
  children?: ReactNode;
}

/** Kompakter Kopfbereich der Unterseiten im Stil der Startseite. */
export function SiteHeader({ title, subtitle, current, image, children }: SiteHeaderProps) {
  return (
    <header className="relative isolate overflow-hidden bg-court text-court-line">
      <CourtArt className="absolute top-1/2 -right-24 -z-10 hidden w-[40rem] -translate-y-1/2 rotate-[-8deg] text-court-line/15 md:block" />
      <div className="mx-auto max-w-[100rem] px-4 pt-5 pb-6 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-semibold text-court-line/90 hover:text-court-line"
          >
            <BallArt className="size-6" />
            Tennis Bochum
          </Link>
          <SiteNav current={current} />
        </div>
        <div className="mt-6 flex items-center gap-4">
          {image}
          <div>
            <h1 className="text-4xl leading-none font-extrabold font-stretch-condensed sm:text-5xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 max-w-2xl text-sm text-court-line/75 sm:text-base">{subtitle}</p>
            )}
          </div>
        </div>
        {children && <div className="mt-6">{children}</div>}
      </div>
    </header>
  );
}
