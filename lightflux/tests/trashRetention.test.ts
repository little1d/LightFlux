import { describe, expect, it } from 'vitest';

import {
  TRASH_RETENTION_MS,
  selectExpiredTrashIds,
  trashDaysRemaining,
} from '../store/todoDomain';
import { normalizeTrashRetentionDays } from '../types/todo';

interface TrashItem {
  id: string;
  trashedAt: number | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const now = 1_000_000_000_000;

describe('selectExpiredTrashIds', () => {
  it('忽略未删除与刚进垃圾桶的项', () => {
    const items: TrashItem[] = [
      { id: 'active', trashedAt: null },
      { id: 'fresh', trashedAt: now - DAY_MS },
    ];
    expect(Array.from(selectExpiredTrashIds(items, now))).toEqual([]);
  });

  it('选出停留满 30 天的项（含恰好 30 天的边界）', () => {
    const items: TrashItem[] = [
      { id: 'boundary', trashedAt: now - TRASH_RETENTION_MS },
      { id: 'old', trashedAt: now - 31 * DAY_MS },
      { id: 'not-quite', trashedAt: now - 30 * DAY_MS + 1 },
    ];
    expect(Array.from(selectExpiredTrashIds(items, now)).sort()).toEqual([
      'boundary',
      'old',
    ]);
  });

  it('支持自定义保留时长', () => {
    const items: TrashItem[] = [
      { id: 'a', trashedAt: now - 7 * DAY_MS },
    ];
    expect(
      Array.from(selectExpiredTrashIds(items, now, 7 * DAY_MS)),
    ).toEqual(['a']);
  });
});

describe('trashDaysRemaining', () => {
  it('向上取整剩余天数，最后一天内返回 0，关闭自动清理时返回 null', () => {
    expect(trashDaysRemaining(now, 30, now)).toBe(30);
    expect(trashDaysRemaining(now - DAY_MS / 2, 30, now)).toBe(30);
    expect(trashDaysRemaining(now - 29 * DAY_MS - 1, 30, now)).toBe(0);
    expect(trashDaysRemaining(now - 40 * DAY_MS, 30, now)).toBe(0);
    expect(trashDaysRemaining(now, null, now)).toBeNull();
  });
});

describe('normalizeTrashRetentionDays', () => {
  it('保留合法选项与「永不」，旧数据或非法值回落到 30 天', () => {
    expect(normalizeTrashRetentionDays(7)).toBe(7);
    expect(normalizeTrashRetentionDays(90)).toBe(90);
    expect(normalizeTrashRetentionDays(null)).toBeNull();
    expect(normalizeTrashRetentionDays(undefined)).toBe(30);
    expect(normalizeTrashRetentionDays(14)).toBe(30);
    expect(normalizeTrashRetentionDays('30')).toBe(30);
  });
});
