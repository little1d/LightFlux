import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/**
 * Whether the app schedules due-date reminders. This is a device preference
 * like appearance, not task data: it stays out of the persisted workspace and
 * backups, so enabling reminders on one machine does not turn them on
 * everywhere. The desktop and browser preview both run on web storage.
 */

const STORAGE_KEY = 'lightflux.task-reminders';
const listeners = new Set<() => void>();

const read = (): boolean => {
  if (Platform.OS !== 'web') {
    return false;
  }
  try {
    return globalThis.localStorage?.getItem(STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
};

let taskReminders = read();

export const isTaskRemindersEnabled = (): boolean => taskReminders;

export const setTaskRemindersEnabled = (value: boolean): void => {
  taskReminders = value;
  if (Platform.OS === 'web') {
    try {
      if (value) {
        globalThis.localStorage?.setItem(STORAGE_KEY, 'on');
      } else {
        globalThis.localStorage?.removeItem(STORAGE_KEY);
      }
    } catch {
      // The choice still applies to this session.
    }
  }
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useTaskRemindersEnabled = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => taskReminders,
    () => false,
  );
