import type { TimeRange } from "./model";
import type { Minutes } from "./time";

/** Vorhersage für eine Stunde ab `start` (Minuten seit Mitternacht, Ortszeit). */
export interface RainHour {
  start: Minutes;
  /** Niederschlagswahrscheinlichkeit in Prozent. */
  probability: number;
  /** Erwartete Menge in mm. */
  mm: number;
}

/** Ab dieser Wahrscheinlichkeit wird eine Stunde als „Regen wahrscheinlich“ markiert. */
export const RAIN_THRESHOLD = 50;

export interface RainRange extends TimeRange {
  /** Höchste Wahrscheinlichkeit im Zeitraum. */
  probability: number;
}

/** Fasst aufeinanderfolgende Regenstunden innerhalb von `window` zusammen. */
export function rainyRanges(
  hours: readonly RainHour[],
  window: TimeRange,
  threshold = RAIN_THRESHOLD,
): RainRange[] {
  const ranges: RainRange[] = [];
  for (const hour of [...hours].sort((a, b) => a.start - b.start)) {
    const start = Math.max(hour.start, window.start);
    const end = Math.min(hour.start + 60, window.end);
    if (hour.probability < threshold || end <= start) continue;
    const last = ranges.at(-1);
    if (last && last.end === start) {
      last.end = end;
      last.probability = Math.max(last.probability, hour.probability);
    } else {
      ranges.push({ start, end, probability: hour.probability });
    }
  }
  return ranges;
}
