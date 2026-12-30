/** Geometrie der Zeitleisten (rein, ohne React → leicht testbar). */
import type { TimeRange } from "@/domain/model";

/** Position eines Zeitfensters in Prozent der sichtbaren Achse (auf die Achse begrenzt). */
export function barPosition(range: TimeRange, axis: TimeRange): { left: number; width: number } {
  const span = axis.end - axis.start;
  const start = Math.max(range.start, axis.start);
  const end = Math.min(range.end, axis.end);
  if (span <= 0 || end <= start) return { left: 0, width: 0 };
  return { left: ((start - axis.start) / span) * 100, width: ((end - start) / span) * 100 };
}

/** Beschriftete Stunden der Achse: bei langen Achsen nur jede zweite (bzw. dritte) Stunde. */
export function axisLabels(axis: TimeRange): { hour: number; left: number }[] {
  const firstHour = Math.ceil(axis.start / 60);
  const lastHour = Math.floor(axis.end / 60);
  const hours = lastHour - firstHour;
  const step = hours > 14 ? 3 : hours > 7 ? 2 : 1;
  const labels: { hour: number; left: number }[] = [];
  for (let hour = firstHour; hour <= lastHour; hour += step) {
    labels.push({ hour, left: ((hour * 60 - axis.start) / (axis.end - axis.start)) * 100 });
  }
  return labels;
}

/** Anzahl der Stunden der Achse – für das Stundenraster im Hintergrund der Spur. */
export function axisHours(axis: TimeRange): number {
  return Math.max(1, (axis.end - axis.start) / 60);
}
