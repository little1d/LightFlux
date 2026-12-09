/** Layout constants and shared types for the application shell. */

export type SelectedTask = {
  id: string;
  readOnly: boolean;
  requestId: number;
};

export const DESKTOP_NAV_WIDTH = 78;
export const DIVIDER_WIDTH = 8;
export const MIN_LIST_WIDTH = 360;
export const MIN_DETAILS_WIDTH = 360;
