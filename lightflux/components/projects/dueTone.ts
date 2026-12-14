import { color } from '../../theme';
import type { DueStatus } from '../../utils/dueStatus';

/** Overdue red, today amber, later dates quiet; shared by cards and preview. */
export const dueColor = (status: DueStatus): string =>
  status === 'overdue'
    ? color.dangerText
    : status === 'today'
      ? color.warningText
      : color.textTertiary;
