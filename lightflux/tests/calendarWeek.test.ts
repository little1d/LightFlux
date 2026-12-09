import { describe, expect, it } from 'vitest';

import {
  addDays,
  formatHourLabel,
  layoutTimedSpans,
  minutesFromTaskTime,
  startOfWeek,
  weekDayKeys,
} from '../utils/calendarWeek';

describe('startOfWeek', () => {
  it('returns the same Monday for every day of that week', () => {
    expect(startOfWeek(new Date(2026, 11, 7))).toEqual(new Date(2026, 11, 7));
    expect(startOfWeek(new Date(2026, 11, 9))).toEqual(new Date(2026, 11, 7));
    expect(startOfWeek(new Date(2026, 11, 13))).toEqual(new Date(2026, 11, 7));
  });

  it('moves a Sunday back six days', () => {
    expect(startOfWeek(new Date(2026, 11, 13))).toEqual(new Date(2026, 11, 7));
  });

  it('crosses a month boundary', () => {
    expect(startOfWeek(new Date(2027, 0, 1))).toEqual(new Date(2026, 11, 28));
  });
});

describe('addDays and weekDayKeys', () => {
  it('lists five weekday keys from Monday', () => {
    expect(weekDayKeys(new Date(2026, 11, 7), 5)).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
    ]);
  });

  it('rolls over the year', () => {
    expect(addDays(new Date(2026, 11, 31), 1)).toEqual(new Date(2027, 0, 1));
  });
});

describe('minutesFromTaskTime', () => {
  it('converts a valid time', () => {
    expect(minutesFromTaskTime('00:00')).toBe(0);
    expect(minutesFromTaskTime('09:30')).toBe(570);
    expect(minutesFromTaskTime('23:59')).toBe(1439);
  });

  it('returns null when there is no time', () => {
    expect(minutesFromTaskTime(null)).toBeNull();
  });
});

describe('layoutTimedSpans', () => {
  const place = (spans: { id: string; start: number; end: number }[]) =>
    Object.fromEntries(layoutTimedSpans(spans));

  it('gives separate spans a single lane', () => {
    expect(place([
      { id: 'a', start: 540, end: 600 },
      { id: 'b', start: 600, end: 660 },
    ])).toEqual({
      a: { lane: 0, lanes: 1 },
      b: { lane: 0, lanes: 1 },
    });
  });

  it('splits a column between two overlapping spans', () => {
    expect(place([
      { id: 'a', start: 540, end: 660 },
      { id: 'b', start: 600, end: 720 },
    ])).toEqual({
      a: { lane: 0, lanes: 2 },
      b: { lane: 1, lanes: 2 },
    });
  });

  it('reuses a lane once its span has ended', () => {
    expect(place([
      { id: 'a', start: 540, end: 600 },
      { id: 'b', start: 570, end: 660 },
      { id: 'c', start: 600, end: 660 },
    ])).toEqual({
      a: { lane: 0, lanes: 2 },
      b: { lane: 1, lanes: 2 },
      c: { lane: 0, lanes: 2 },
    });
  });

  it('starts a new cluster after a gap', () => {
    expect(place([
      { id: 'a', start: 540, end: 600 },
      { id: 'b', start: 600, end: 660 },
      { id: 'c', start: 660, end: 720 },
    ])).toEqual({
      a: { lane: 0, lanes: 1 },
      b: { lane: 0, lanes: 1 },
      c: { lane: 0, lanes: 1 },
    });
  });

  it('keeps identical starts in order', () => {
    expect(place([
      { id: 'b', start: 540, end: 600 },
      { id: 'a', start: 540, end: 600 },
    ])).toEqual({
      a: { lane: 0, lanes: 2 },
      b: { lane: 1, lanes: 2 },
    });
  });

  it('does not mutate the input', () => {
    const spans = [
      { id: 'a', start: 600, end: 660 },
      { id: 'b', start: 540, end: 720 },
    ];
    layoutTimedSpans(spans);
    expect(spans[0].id).toBe('a');
    expect(spans[1].id).toBe('b');
  });
});

describe('formatHourLabel', () => {
  it('uses 24-hour labels in Chinese', () => {
    expect(formatHourLabel(0, 'zh')).toBe('00:00');
    expect(formatHourLabel(9, 'zh')).toBe('09:00');
    expect(formatHourLabel(13, 'zh')).toBe('13:00');
  });

  it('uses 12-hour labels in English', () => {
    expect(formatHourLabel(0, 'en')).toBe('12 AM');
    expect(formatHourLabel(9, 'en')).toBe('9 AM');
    expect(formatHourLabel(12, 'en')).toBe('12 PM');
    expect(formatHourLabel(13, 'en')).toBe('1 PM');
  });
});
