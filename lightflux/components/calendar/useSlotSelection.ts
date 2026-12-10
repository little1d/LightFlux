import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Press-and-drag inside a day column to pick a time range, then hand it to
 * quick add. A click without moving selects one 30-minute slot. Pointer events
 * are handled directly (like the board drag) so it behaves the same in the
 * Tauri WebView, where native drag gestures are unreliable.
 */

const SNAP_MINUTES = 30;
const DRAG_THRESHOLD = 4;
const MAX_MINUTES = 24 * 60;

export interface SlotSelection {
  /** Minutes from midnight, snapped to 30. */
  end: number;
  start: number;
}

interface SlotSelectionArgs {
  dateKey: string;
  hourHeight: number;
  onSelect: (dateKey: string, startMinutes: number, endMinutes: number) => void;
}

export const useSlotSelection = ({
  dateKey,
  hourHeight,
  onSelect,
}: SlotSelectionArgs) => {
  const [selection, setSelection] = useState<SlotSelection | null>(null);
  const live = useRef({ dateKey, hourHeight, onSelect });
  live.current = { dateKey, hourHeight, onSelect };
  const cleanup = useRef<null | (() => void)>(null);

  useEffect(
    () => () => {
      cleanup.current?.();
    },
    [],
  );

  const snap = (minutes: number) =>
    Math.max(
      0,
      Math.min(
        MAX_MINUTES,
        Math.round(minutes / SNAP_MINUTES) * SNAP_MINUTES,
      ),
    );

  const onPointerDown = useCallback((event: unknown) => {
    const nativeEvent =
      (event as { nativeEvent?: PointerEvent; button?: number })
        .nativeEvent ?? (event as PointerEvent);
    if (nativeEvent.button !== 0 || cleanup.current) {
      return;
    }
    const target = nativeEvent.target as Element | null;
    if (target?.closest('[data-lf-event-block]')) {
      return;
    }
    const column = target?.closest<HTMLElement>('[data-lf-day-column]');
    if (!column) {
      return;
    }
    const rect = column.getBoundingClientRect();
    const minutesAt = (clientY: number) =>
      snap(((clientY - rect.top) / live.current.hourHeight) * 60);

    const anchor = minutesAt(nativeEvent.clientY);
    let moved = false;
    const apply = (current: number) => {
      const start = Math.min(anchor, current);
      const end = Math.max(anchor, current);
      setSelection({
        start,
        end: end === start ? Math.min(MAX_MINUTES, start + SNAP_MINUTES) : end,
      });
    };
    apply(anchor);

    const handleMove = (moveEvent: PointerEvent) => {
      if (
        !moved &&
        Math.abs(moveEvent.clientY - nativeEvent.clientY) >= DRAG_THRESHOLD
      ) {
        moved = true;
        document.body.style.userSelect = 'none';
      }
      apply(minutesAt(moveEvent.clientY));
    };

    const finish = (commit: boolean, clientY: number) => {
      cleanup.current?.();
      cleanup.current = null;
      document.body.style.userSelect = '';
      setSelection(null);
      if (!commit) {
        return;
      }
      // Use the release position, not the press position: a drag is a range.
      const current = minutesAt(clientY);
      const start = Math.min(anchor, current);
      const end = Math.max(anchor, current);
      live.current.onSelect(
        live.current.dateKey,
        start,
        Math.min(MAX_MINUTES, end === start ? start + SNAP_MINUTES : end),
      );
    };

    const handleUp = (upEvent: PointerEvent) => finish(true, upEvent.clientY);
    const handleCancel = () => finish(false, nativeEvent.clientY);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleCancel);
    cleanup.current = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
      document.body.style.userSelect = '';
    };
  }, []);

  return {
    bind: { onPointerDown } as { onPointerDown: (event: unknown) => void },
    selection,
  };
};
