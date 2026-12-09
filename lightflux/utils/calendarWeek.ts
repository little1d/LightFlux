import { toDateKey } from './date';

/**
 * Helpers for the week time grid. Kept pure so the layout rules — where a
 * task sits on the clock and how overlapping tasks share a column — can be
 * tested without rendering anything.
 */

export const MINUTES_PER_DAY = 24 * 60;

/** Monday-first week start. `Date#getDay()` is 0 for Sunday. */
export const startOfWeek = (date: Date): Date => {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  day.setDate(day.getDate() - ((day.getDay() + 6) % 7));
  return day;
};

export const addDays = (date: Date, amount: number): Date => {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + amount);
  return next;
};

/** Date keys for `count` days starting at `start`. */
export const weekDayKeys = (start: Date, count: number): string[] =>
  Array.from({ length: count }, (_, index) =>
    toDateKey(addDays(start, index)),
  );

/** "09:30" → 570. Returns null for a missing or malformed time. */
export const minutesFromTaskTime = (time: string | null): number | null => {
  if (!time) {
    return null;
  }
  const [hours, minutes] = time.split(':').map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return null;
  }
  return Math.max(0, Math.min(MINUTES_PER_DAY - 1, hours * 60 + minutes));
};

/** A task occupies `durationMinutes` from its start; there is no end time. */
export const DEFAULT_DURATION_MINUTES = 60;

export type TimedSpan = {
  id: string;
  start: number;
  end: number;
};

export type SpanPlacement = {
  /** Zero-based column inside the cluster. */
  lane: number;
  /** How many columns the cluster needs. */
  lanes: number;
};

/**
 * Places overlapping spans side by side. Spans form a cluster while each one
 * starts before every earlier span in it has ended; inside a cluster each span
 * takes the first column that is free at its start, and every span in the
 * cluster gets the same column count so the width stays uniform.
 */
export const layoutTimedSpans = (
  spans: TimedSpan[],
): Map<string, SpanPlacement> => {
  const ordered = [...spans].sort(
    (a, b) => a.start - b.start || a.end - b.end || a.id.localeCompare(b.id),
  );
  const placement = new Map<string, SpanPlacement>();
  let cluster: TimedSpan[] = [];
  let clusterEnd = 0;

  const flush = () => {
    if (cluster.length === 0) {
      return;
    }
    const laneEnds: number[] = [];
    const laneById = new Map<string, number>();
    cluster.forEach((span) => {
      const lane = laneEnds.findIndex((end) => end <= span.start);
      if (lane === -1) {
        laneEnds.push(span.end);
        laneById.set(span.id, laneEnds.length - 1);
      } else {
        laneEnds[lane] = span.end;
        laneById.set(span.id, lane);
      }
    });
    cluster.forEach((span) =>
      placement.set(span.id, {
        lane: laneById.get(span.id) ?? 0,
        lanes: laneEnds.length,
      }),
    );
    cluster = [];
  };

  ordered.forEach((span) => {
    if (cluster.length === 0) {
      cluster = [span];
      clusterEnd = span.end;
      return;
    }
    if (span.start >= clusterEnd) {
      flush();
      cluster = [span];
      clusterEnd = span.end;
      return;
    }
    cluster.push(span);
    clusterEnd = Math.max(clusterEnd, span.end);
  });
  flush();

  return placement;
};

const pad = (value: number) => value.toString().padStart(2, '0');

/** "09:00" in Chinese, "9 AM" in English. */
export const formatHourLabel = (
  hour: number,
  language: 'zh' | 'en',
): string => {
  if (language === 'zh') {
    return `${pad(hour)}:00`;
  }
  if (hour === 0) {
    return '12 AM';
  }
  if (hour < 12) {
    return `${hour} AM`;
  }
  if (hour === 12) {
    return '12 PM';
  }
  return `${hour - 12} PM`;
};
