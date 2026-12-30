import type { TimeRange } from "./model";

export function duration(range: TimeRange): number {
  return range.end - range.start;
}

/** Sortiert und verschmilzt überlappende oder direkt aneinandergrenzende Intervalle. */
export function mergeRanges(ranges: readonly TimeRange[]): TimeRange[] {
  const sorted = ranges
    .filter((range) => range.end > range.start)
    .map((range) => ({ ...range }))
    .sort((a, b) => a.start - b.start);
  const merged: TimeRange[] = [];
  for (const range of sorted) {
    const last = merged.at(-1);
    if (last && range.start <= last.end) {
      last.end = Math.max(last.end, range.end);
    } else {
      merged.push(range);
    }
  }
  return merged;
}

/** `base` minus alle `holes`. */
export function subtractRanges(base: TimeRange, holes: readonly TimeRange[]): TimeRange[] {
  const result: TimeRange[] = [];
  let cursor = base.start;
  for (const hole of mergeRanges(holes)) {
    if (hole.end <= cursor) continue;
    if (hole.start >= base.end) break;
    if (hole.start > cursor) result.push({ start: cursor, end: hole.start });
    cursor = Math.max(cursor, hole.end);
  }
  if (cursor < base.end) result.push({ start: cursor, end: base.end });
  return result;
}

/** Schneidet alle Intervalle auf das Fenster `window` zu. */
export function clipRanges(ranges: readonly TimeRange[], window: TimeRange): TimeRange[] {
  return ranges
    .map((range) => ({
      start: Math.max(range.start, window.start),
      end: Math.min(range.end, window.end),
    }))
    .filter((range) => range.end > range.start);
}

export function totalDuration(ranges: readonly TimeRange[]): number {
  return ranges.reduce((sum, range) => sum + duration(range), 0);
}
