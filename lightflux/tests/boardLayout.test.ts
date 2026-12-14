import { describe, expect, it } from 'vitest';

import {
  BOARD_COLUMN_GAP,
  BOARD_COLUMN_MAX_WIDTH,
  BOARD_COLUMN_MIN_WIDTH,
  boardColumns,
} from '../components/projects/boardLayout';

describe('board columns', () => {
  it('fits every project on one row when the window is wide enough', () => {
    expect(boardColumns(1600, 5)).toEqual({ perRow: 5, width: 310 });
    expect(boardColumns(1600, 4)).toEqual({ perRow: 4, width: 340 });
  });

  it('wraps instead of shrinking a column below a readable width', () => {
    // Four columns share the row at 241px; the fifth wraps onto row two.
    expect(boardColumns(1000, 5)).toEqual({ perRow: 4, width: 241 });
    expect(boardColumns(500, 3)).toEqual({ perRow: 2, width: 244 });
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
