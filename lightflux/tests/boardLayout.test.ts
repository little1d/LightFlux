import { describe, expect, it } from 'vitest';

import {
  BOARD_COLUMN_GAP,
  BOARD_COLUMN_MAX_WIDTH,
  BOARD_COLUMN_MIN_WIDTH,
  boardColumns,
  columnUnderPointer,
} from '../components/projects/boardLayout';

describe('board columns', () => {
  it('fits every project on one row when the window is wide enough', () => {
    expect(boardColumns(1600, 5)).toEqual({ perRow: 5, width: 310 });
    expect(boardColumns(1600, 4)).toEqual({ perRow: 4, width: 340 });
  });

  it('wraps instead of shrinking a column below a readable width', () => {
    // 1000px fits three 264px columns; the rest wrap onto another row.
    expect(boardColumns(1000, 5)).toEqual({ perRow: 3, width: 325 });
    expect(boardColumns(560, 3)).toEqual({ perRow: 2, width: 274 });
  });

  it('keeps a single narrow column fully visible', () => {
    expect(boardColumns(200, 3)).toEqual({ perRow: 1, width: 200 });
  });

  it('falls back to a stable width before the first layout pass', () => {
    expect(boardColumns(0, 3)).toEqual({ perRow: 3, width: 280 });
    expect(boardColumns(Number.NaN, 2)).toEqual({ perRow: 2, width: 280 });
  });

  it('still returns a usable layout without projects', () => {
    expect(boardColumns(1200, 0)).toEqual({ perRow: 1, width: 280 });
  });

  it('never returns a width outside the design bounds', () => {
    for (const available of [120, 240, 360, 720, 1280, 2560]) {
      for (const count of [1, 2, 3, 6, 12]) {
        const { perRow, width } = boardColumns(available, count);
        expect(perRow).toBeGreaterThanOrEqual(1);
        expect(perRow).toBeLessThanOrEqual(count);
        expect(width).toBeLessThanOrEqual(BOARD_COLUMN_MAX_WIDTH);
        if (perRow > 1) {
          expect(width).toBeGreaterThanOrEqual(BOARD_COLUMN_MIN_WIDTH);
          expect(perRow * width + BOARD_COLUMN_GAP * (perRow - 1)).toBeLessThanOrEqual(
            available,
          );
        }
      }
    }
  });
});

describe('drop target under the pointer', () => {
  // Row one: a tall column and a short one. Row two: one column.
  const columns = [
    { left: 0, right: 300, top: 0, bottom: 500 },
    { left: 312, right: 612, top: 0, bottom: 160 },
    { left: 0, right: 300, top: 512, bottom: 700 },
  ];

  it('picks the column the pointer is inside', () => {
    expect(columnUnderPointer(columns, 100, 100)).toBe(0);
    expect(columnUnderPointer(columns, 400, 100)).toBe(1);
    expect(columnUnderPointer(columns, 100, 600)).toBe(2);
  });

  it('treats the space under a short column as part of it', () => {
    // Below the short column but above the tallest column's bottom in its row.
    expect(columnUnderPointer(columns, 400, 420)).toBe(1);
  });

  it('ignores the gaps between columns and empty board below every row', () => {
    expect(columnUnderPointer(columns, 306, 100)).toBe(-1);
    expect(columnUnderPointer(columns, 400, 640)).toBe(-1);
    expect(columnUnderPointer(columns, 100, 900)).toBe(-1);
  });
});
