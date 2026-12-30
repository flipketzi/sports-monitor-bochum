import Image from "next/image";

interface ClubLogoProps {
  name: string;
  logo?: string;
}

/** Monogramm aus den ersten Buchstaben der prägenden Namensteile, z. B. „TG Friederika“ → „TF“. */
export function monogram(name: string): string {
  const words = name
    .replace(/\b(e\.\s?V\.|\d+)\b/g, "")
    .split(/[\s/-]+/)
    .filter((word) => /^\p{L}/u.test(word));
  return words
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join("");
}

/** Vereinslogo auf weißem Grund (wirkt auf hellem und dunklem Hintergrund), sonst Monogramm. */
export function ClubLogo({ name, logo }: ClubLogoProps) {
  if (!logo) {
    return (
      <span
        aria-hidden="true"
        className="grid size-14 shrink-0 place-items-center rounded-full bg-court font-bold text-ball font-stretch-condensed text-xl"
      >
        {monogram(name)}
      </span>
    );
  }
  return (
    <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-white p-1.5 shadow-[0_0_0_1px_var(--color-line)]">
      <Image
        src={logo}
        alt=""
        width={48}
        height={48}
        unoptimized={logo.endsWith(".svg")}
        className="size-full object-contain"
      />
    </span>
  );
}
