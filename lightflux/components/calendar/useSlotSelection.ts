import type { SlotSelection } from './useSlotSelection.web';

/**
 * Native builds do not offer press-and-drag slot selection (iOS is frozen);
 * the grid still renders and the sheet's add button remains available.
 */
export const useSlotSelection = (_args: {
  dateKey: string;
  hourHeight: number;
  onSelect: (dateKey: string, startMinutes: number, endMinutes: number) => void;
}): {
  bind: { onPointerDown: (event: unknown) => void };
  selection: SlotSelection | null;
} => ({
  bind: { onPointerDown: () => undefined },
  selection: null,
});
