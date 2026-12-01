/**
 * Low-level helpers shared by the workspace rules: HTTP-shaped errors, id
 * validation, date/time validation, and the state and UUID primitives.
 */

export const isCurrentAppState = (value) => value?.schemaVersion === 12 && Array.isArray(value.todos) && Array.isArray(value.projects);
export const randomUUID = () => globalThis.crypto.randomUUID();

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TASK_TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
export const PRIORITIES = new Set(['none', 'high', 'medium', 'low']);

export const isDateKey = (value) => {
  if (typeof value !== 'string' || !DATE_KEY_PATTERN.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};
export const isTaskTime = (value) =>
  typeof value === 'string' && TASK_TIME_PATTERN.test(value);

export const httpError = (status, message, details = {}) => {
  const error = new Error(message);
  error.status = status;
  Object.assign(error, details);
  return error;
};


export const requireId = (value, name) => {
  if (typeof value !== 'string' || !value.trim()) {
    throw httpError(400, `${name} is required.`);
  }
  return value.trim();
};
