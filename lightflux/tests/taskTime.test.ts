import { describe, expect, it } from 'vitest';

import {
  normalizeEndTime,
  normalizeTaskTime,
  timeFromMinutes,
} from '../utils/taskTime';

describe('normalizeEndTime', () => {
  it('keeps an end after the start', () => {
    expect(normalizeEndTime('09:00', '10:30')).toBe('10:30');
  });

  it('drops an end without a start', () => {
    expect(normalizeEndTime(null, '10:30')).toBeNull();
  });

  it('drops an end at or before the start', () => {
    expect(normalizeEndTime('09:00', '09:00')).toBeNull();
    expect(normalizeEndTime('09:00', '08:59')).toBeNull();
  });

  it('drops a malformed end', () => {
    expect(normalizeEndTime('09:00', '25:00')).toBeNull();
    expect(normalizeEndTime('09:00', '9:30')).toBeNull();
  });
});

describe('timeFromMinutes', () => {
  it('formats whole and half hours', () => {
    expect(timeFromMinutes(0)).toBe('00:00');
    expect(timeFromMinutes(570)).toBe('09:30');
    expect(timeFromMinutes(1439)).toBe('23:59');
  });

  it('clamps to a real clock time', () => {
    expect(timeFromMinutes(-30)).toBe('00:00');
    expect(timeFromMinutes(2000)).toBe('23:59');
  });
});

describe('normalizeTaskTime', () => {
  it('accepts HH:MM only', () => {
    expect(normalizeTaskTime('09:30')).toBe('09:30');
    expect(normalizeTaskTime('24:00')).toBeNull();
    expect(normalizeTaskTime(null)).toBeNull();
  });
});
