/**
 * User data colors: the swatches stored on a Project or Milestone.
 *
 * Unlike interface tokens (`tokens.ts`), these are persisted hex values that
 * belong to the user's data and look the same in light and dark mode. This file
 * has no side effects so that store, agent and service code can import it.
 *
 * `PROJECT_COLORS` must match `PROJECT_COLORS` in `shared/workspace.mjs`;
 * `tests/palette.test.ts` enforces that.
 */

/** Inbox color, and the fallback for a Project without a valid stored color. */
export const DEFAULT_PROJECT_COLOR = '#8B7EFF';

/** New Projects cycle through these in order. */
export const PROJECT_COLORS = [
  DEFAULT_PROJECT_COLOR,
  '#55B9A5',
  '#EEA45E',
  '#6EA7E8',
  '#DD7C91',
] as const;

export const nextProjectColor = (projectCount: number) =>
  PROJECT_COLORS[projectCount % PROJECT_COLORS.length];

/** Default swatch for each Milestone type. */
export const MILESTONE_TYPE_COLORS = {
  anniversary: '#F28B82',
  countdown: '#6D8DF5',
  birthday: '#F2A65A',
  holiday: '#55B9A5',
  custom: DEFAULT_PROJECT_COLOR,
} as const;

/** Swatches offered in the Milestone editor, in display order. */
export const MILESTONE_COLORS = [
  MILESTONE_TYPE_COLORS.anniversary,
  MILESTONE_TYPE_COLORS.birthday,
  MILESTONE_TYPE_COLORS.holiday,
  MILESTONE_TYPE_COLORS.countdown,
  MILESTONE_TYPE_COLORS.custom,
] as const;
