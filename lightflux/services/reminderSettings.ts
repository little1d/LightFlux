import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/**
 * Whether the app schedules due-date reminders, and how early. These are
 * device preferences like appearance, not task data: they stay out of the
 * persisted workspace and backups, so enabling reminders on one machine does
 * not turn them on everywhere. The desktop and browser preview both run on
 * web storage.
 */

const ENABLED_KEY = 'lightflux.task-reminders';
const LEAD_KEY = 'lightflux.task-reminder-lead';
const listeners = new Set<() => void>();

export const REMINDER_LEAD_OPTIONS = [5, 10, 15, 30, 60] as const;
export type ReminderLeadMinutes = (typeof REMINDER_LEAD_OPTIONS)[number];
export const DEFAULT_REMINDER_LEAD_MINUTES: ReminderLeadMinutes = 30;

const readEnabled = (): boolean => {
  if (Platform.OS !== 'web') {
    return false;
  }
  try {
    return globalThis.localStorage?.getItem(ENABLED_KEY) === 'on';
  } catch {
    return false;
  }
};

const readLead = (): ReminderLeadMinutes => {
  if (Platform.OS !== 'web') {
    return DEFAULT_REMINDER_LEAD_MINUTES;
  }
  try {
    const stored = Number(globalThis.localStorage?.getItem(LEAD_KEY));
    return (REMINDER_LEAD_OPTIONS as readonly number[]).includes(stored)
      ? (stored as ReminderLeadMinutes)
      : DEFAULT_REMINDER_LEAD_MINUTES;
  } catch {
    return DEFAULT_REMINDER_LEAD_MINUTES;
  }
};

let taskReminders = readEnabled();
let reminderLead = readLead();

const write = (key: string, value: string | null) => {
  if (Platform.OS !== 'web') {
    return;
  }
  try {
    if (value === null) {
      globalThis.localStorage?.removeItem(key);
    } else {
      globalThis.localStorage?.setItem(key, value);
    }
  } catch {
    // The choice still applies to this session.
  }
};

export const isTaskRemindersEnabled = (): boolean => taskReminders;

export const getTaskReminderLeadMinutes = (): ReminderLeadMinutes =>
  reminderLead;

export const setTaskRemindersEnabled = (value: boolean): void => {
  taskReminders = value;
  write(ENABLED_KEY, value ? 'on' : null);
  listeners.forEach((listener) => listener());
};

export const setTaskReminderLeadMinutes = (
  value: ReminderLeadMinutes,
): void => {
  reminderLead = value;
  write(
    LEAD_KEY,
    value === DEFAULT_REMINDER_LEAD_MINUTES ? null : String(value),
  );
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

export const useTaskReminderLeadMinutes = (): ReminderLeadMinutes =>
  useSyncExternalStore(
    subscribe,
    () => reminderLead,
    () => DEFAULT_REMINDER_LEAD_MINUTES,
  );
