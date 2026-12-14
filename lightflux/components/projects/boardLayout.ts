/**
 * Board column sizing. The board never scrolls sideways: columns shrink to
 * share the available width until they reach a readable minimum, then wrap
 * onto another row. A horizontal-only strip forced people to swipe through
 * projects, and a plain mouse wheel does not scroll sideways in a WebView.
 */

export const BOARD_COLUMN_GAP = 12;
/** Below this a card title turns into a column of single characters. */
export const BOARD_COLUMN_MIN_WIDTH = 236;
/** Past this a column looks empty for a few short titles. */
export const BOARD_COLUMN_MAX_WIDTH = 340;
/** Used before the first layout pass tells us how wide the board really is. */
export const BOARD_COLUMN_FALLBACK_WIDTH = 280;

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
