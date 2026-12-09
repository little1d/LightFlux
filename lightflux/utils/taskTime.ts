const TASK_TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export const TASK_TIME_OPTIONS = Array.from({ length: 48 }, (_, index) => {
  const totalMinutes = index * 30;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes
    .toString()
    .padStart(2, '0')}`;
});

export const isTaskTime = (value: unknown): value is string =>
  typeof value === 'string' && TASK_TIME_PATTERN.test(value);

export const normalizeTaskTime = (value: unknown): string | null =>
  isTaskTime(value) ? value : null;

/**
 * An end time only makes sense with a start, and only after it. "HH:MM"
 * strings compare correctly as text, so a plain comparison is enough.
 */
export const normalizeEndTime = (
  start: string | null,
  end: unknown,
): string | null =>
  start && isTaskTime(end) && end > start ? end : null;

/** 570 → "09:30", clamped to a real clock time. */
export const timeFromMinutes = (minutes: number): string => {
  const bounded = Math.max(0, Math.min(23 * 60 + 59, Math.round(minutes)));
  const hours = Math.floor(bounded / 60);
  return `${hours.toString().padStart(2, '0')}:${(bounded % 60)
    .toString()
    .padStart(2, '0')}`;
};
