/**
 * Board column sizing. The board never scrolls sideways: columns shrink to
 * share the available width until they reach a readable minimum, then wrap
 * onto another row. A horizontal-only strip forced people to swipe through
 * projects, and a plain mouse wheel does not scroll sideways in a WebView.
 */

export const BOARD_COLUMN_GAP = 12;
/**
 * Below this a two-line card title starts breaking mid-phrase; at 264 a
 * typical Chinese task title fits in two lines with the checkbox beside it.
 */
export const BOARD_COLUMN_MIN_WIDTH = 264;
/** Past this a column looks empty for a few short titles. */
export const BOARD_COLUMN_MAX_WIDTH = 340;
/** Used before the first layout pass tells us how wide the board really is. */
export const BOARD_COLUMN_FALLBACK_WIDTH = 280;
/**
 * A column hugs its cards, but never shrinks below a target you can drop on:
 * header, one card and the add button.
 */
export const BOARD_COLUMN_MIN_HEIGHT = 148;

export interface BoardColumns {
  /** Columns on one row; the rest wrap onto the next row. */
  perRow: number;
  width: number;
}

export const boardColumns = (
  availableWidth: number,
  columnCount: number,
): BoardColumns => {
  if (columnCount <= 0) {
    return { perRow: 1, width: BOARD_COLUMN_FALLBACK_WIDTH };
  }
  if (!Number.isFinite(availableWidth) || availableWidth <= 0) {
    return { perRow: columnCount, width: BOARD_COLUMN_FALLBACK_WIDTH };
  }

  const fitting = Math.floor(
    (availableWidth + BOARD_COLUMN_GAP) /
      (BOARD_COLUMN_MIN_WIDTH + BOARD_COLUMN_GAP),
  );
  const perRow = Math.max(1, Math.min(columnCount, fitting));
  const share = Math.floor(
    (availableWidth - BOARD_COLUMN_GAP * (perRow - 1)) / perRow,
  );
  // A single column may be narrower than the minimum: a narrow window must
  // still show the whole column rather than clip it.
  const width =
    perRow === 1
      ? Math.min(BOARD_COLUMN_MAX_WIDTH, availableWidth)
      : Math.min(BOARD_COLUMN_MAX_WIDTH, Math.max(1, share));

  return { perRow, width };
};

export interface ColumnRect {
  bottom: number;
  left: number;
  right: number;
  top: number;
}

/**
 * Which column a drop lands in when the pointer is not over one. Columns hug
 * their content, so the space under a short column is empty board; treat it as
 * part of that column down to the bottom of the tallest column in the same
 * row, which is what an equal-height layout used to give us.
 */
export const columnUnderPointer = (
  columns: ColumnRect[],
  x: number,
  y: number,
): number => {
  const direct = columns.findIndex(
    (rect) =>
      x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom,
  );
  if (direct >= 0) {
    return direct;
  }
  let match = -1;
  columns.forEach((rect, index) => {
    if (x < rect.left || x > rect.right || y < rect.top) {
      return;
    }
    // Columns on one row share a top edge (within a pixel of rounding).
    const rowBottom = Math.max(
      ...columns
        .filter((other) => Math.abs(other.top - rect.top) <= 1)
        .map((other) => other.bottom),
    );
    if (y <= rowBottom) {
      match = index;
    }
  });
  return match;
};
