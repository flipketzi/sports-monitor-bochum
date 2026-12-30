/** Eigene Illustrationen und Symbole (inline SVG, keine fremden Bildrechte). */

interface IconProps {
  className?: string;
}

/** Tennisplatz in Draufsicht mit Doppel-/Einzellinien, Aufschlagfeldern und Netz. */
export function CourtArt({ className }: IconProps) {
  return (
    <svg viewBox="0 0 400 220" fill="none" aria-hidden="true" className={className}>
      <g stroke="currentColor" strokeWidth="2.5">
        <rect x="10" y="10" width="380" height="200" />
        <line x1="10" y1="35" x2="390" y2="35" />
        <line x1="10" y1="185" x2="390" y2="185" />
        <line x1="95" y1="35" x2="95" y2="185" />
        <line x1="305" y1="35" x2="305" y2="185" />
        <line x1="95" y1="110" x2="305" y2="110" />
        <line x1="10" y1="110" x2="20" y2="110" />
        <line x1="380" y1="110" x2="390" y2="110" />
      </g>
      <line
        x1="200"
        y1="0"
        x2="200"
        y2="220"
        stroke="currentColor"
        strokeWidth="4"
        strokeDasharray="3 5"
      />
    </svg>
  );
}

/** Tennisball mit Naht. */
export function BallArt({ className }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <circle cx="32" cy="32" r="30" fill="var(--color-ball)" />
      <path
        d="M10 12c10 8 14 32 2 42M54 10c-10 9-14 33-2 44"
        fill="none"
        stroke="#f8fbe9"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Hallendach – für Hallenplätze. */
export function IndoorIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M3 20V10.5L12 4l9 6.5V20M7 20v-6h10v6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Sonne – für Freiplätze. */
export function OutdoorIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Pfeil aus einem Kasten – Link öffnet eine externe Seite. */
export function ExternalIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChevronIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="m9 5 7 7-7 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/** Stern für Favoriten; `filled` = markiert. */
export function StarIcon({ className, filled = false }: IconProps & { filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}
