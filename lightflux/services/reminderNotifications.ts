import { Platform } from 'react-native';

import type { Language, Milestone, Todo } from '../types/todo';
import { buildMilestoneReminderSchedules } from '../utils/milestoneReminder';
import { buildTaskReminderSchedules } from '../utils/taskReminder';
import {
  getTaskReminderLeadMinutes,
  isTaskRemindersEnabled,
} from './reminderSettings';

/**
 * OS notifications for scheduled reminders. Two sources share the plumbing:
 * milestone countdowns and task due dates. Each source owns its own identifier
 * range and payload tag, so reconciling one never cancels the other.
 */

const ANDROID_CHANNEL_ID = 'reminders';
const MAX_SCHEDULES = 500;
const MAX_IOS_SCHEDULES = 60;
const MAX_WEB_TIMEOUT_MS = 2_147_000_000;
const TAURI_ID_RANGE = 1_000_000_000;

export interface ReminderSchedule {
  key: string;
  fireDate: Date;
  title: string;
  body: string;
  data: Record<string, string>;
  /** The moment has passed but the thing is still due: show it now. */
  imminent?: boolean;
}

interface ReminderSource {
  id: string;
  idBase: number;
}

const MILESTONE_SOURCE: ReminderSource = {
  id: 'lightflux-milestone',
  idBase: 1_000_000_000,
};
const TASK_SOURCE: ReminderSource = {
  id: 'lightflux-task',
  idBase: 2_000_000_000,
};

interface WebTimerState {
  cancelled: boolean;
  handle: ReturnType<typeof setTimeout> | null;
}

const webTimers = new Map<string, WebTimerState>();
// Imminent reminders fire once per app session; reconciling again must not
// repeat them.
const imminentShown = new Set<string>();
let nativeHandlerConfigured = false;
let reconciliationQueue = Promise.resolve();

const loadTauriNotifications = async () => {
  if (Platform.OS !== 'web') {
    return null;
  }
  try {
    const { isTauri } = await import('@tauri-apps/api/core');
    return isTauri()
      ? await import('@tauri-apps/plugin-notification')
      : null;
  } catch {
    return null;
  }
};

const configureExpoNotifications = async () => {
  const notifications = await import('expo-notifications');
  if (!nativeHandlerConfigured) {
    notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
    nativeHandlerConfigured = true;
  }
  if (Platform.OS === 'android') {
    await notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'Reminders',
      importance: notifications.AndroidImportance.DEFAULT,
      sound: 'default',
    });
  }
  return notifications;
};

export const requestNotificationPermission = async (): Promise<boolean> => {
  try {
    if (Platform.OS === 'web') {
      const tauriNotifications = await loadTauriNotifications();
      if (tauriNotifications) {
        if (await tauriNotifications.isPermissionGranted()) {
          return true;
        }
        return (await tauriNotifications.requestPermission()) === 'granted';
      }
      if (typeof Notification === 'undefined') {
        return false;
      }
      if (Notification.permission === 'granted') {
        return true;
      }
      return (await Notification.requestPermission()) === 'granted';
    }

    const notifications = await configureExpoNotifications();
    const existing = await notifications.getPermissionsAsync();
    if (existing.granted) {
      return true;
    }
    return (await notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
};

const hasNotificationPermission = async (): Promise<boolean> => {
  if (Platform.OS === 'web') {
    const tauriNotifications = await loadTauriNotifications();
    if (tauriNotifications) {
      return tauriNotifications.isPermissionGranted();
    }
    return (
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'
    );
  }
  const notifications = await configureExpoNotifications();
  return (await notifications.getPermissionsAsync()).granted;
};

const reconcileExpoNotifications = async (
  source: ReminderSource,
  schedules: ReminderSchedule[],
) => {
  const notifications = await configureExpoNotifications();
  const scheduled = await notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((request) => request.content.data?.source === source.id)
      .map((request) =>
        notifications.cancelScheduledNotificationAsync(request.identifier),
      ),
  );
  if (!(await hasNotificationPermission())) {
    return;
  }

  const nativeSchedules =
    Platform.OS === 'ios' ? schedules.slice(0, MAX_IOS_SCHEDULES) : schedules;
  await Promise.all(
    nativeSchedules.map((schedule) =>
      notifications.scheduleNotificationAsync({
        identifier: `${source.id}:${schedule.key}`,
        content: {
          title: schedule.title,
          body: schedule.body,
          sound: 'default',
          data: { source: source.id, ...schedule.data },
        },
        trigger: {
          type: notifications.SchedulableTriggerInputTypes.DATE,
          date: schedule.fireDate,
          ...(Platform.OS === 'android'
            ? { channelId: ANDROID_CHANNEL_ID }
            : {}),
        },
      }),
    ),
  );
};

const tauriNotificationId = (source: ReminderSource, key: string): number => {
  let hash = 2_166_136_261;
  for (let index = 0; index < key.length; index += 1) {
    hash ^= key.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return source.idBase + ((hash >>> 0) % TAURI_ID_RANGE);
};

const reconcileTauriNotifications = async (
  source: ReminderSource,
  schedules: ReminderSchedule[],
  notifications: NonNullable<
    Awaited<ReturnType<typeof loadTauriNotifications>>
  >,
) => {
  const existingIds = (await notifications.pending())
    .map((notification) => notification.id)
    .filter(
      (id) => id >= source.idBase && id < source.idBase + TAURI_ID_RANGE,
    );
  if (existingIds.length > 0) {
    await notifications.cancel(existingIds);
  }
  if (!(await notifications.isPermissionGranted())) {
    return;
  }

  schedules.forEach((schedule) => {
    notifications.sendNotification({
      id: tauriNotificationId(source, schedule.key),
      title: schedule.title,
      body: schedule.body,
      schedule: notifications.Schedule.at(schedule.fireDate),
      extra: { source: source.id, ...schedule.data },
    });
  });
};

/**
 * Cancels in-page timers. With a source it clears only that source's timers,
 * so reconciling task reminders never cancels milestone reminders (and vice
 * versa); without one it clears everything, for unmount.
 */
export const clearRuntimeReminders = (source?: ReminderSource) => {
  const prefix = source ? `${source.id}:` : '';
  [...webTimers.entries()].forEach(([key, state]) => {
    if (!key.startsWith(prefix)) {
      return;
    }
    state.cancelled = true;
    if (state.handle) {
      clearTimeout(state.handle);
    }
    webTimers.delete(key);
  });
};

const showBrowserNotification = (
  source: ReminderSource,
  schedule: ReminderSchedule,
) => {
  if (
    typeof Notification === 'undefined' ||
    Notification.permission !== 'granted'
  ) {
    return;
  }
  new Notification(schedule.title, {
    body: schedule.body,
    tag: `${source.id}:${schedule.key}`,
  });
};

const armBrowserTimer = (
  source: ReminderSource,
  schedule: ReminderSchedule,
  state: WebTimerState,
) => {
  if (state.cancelled) {
    return;
  }
  const delay = schedule.fireDate.getTime() - Date.now();
  if (delay <= 0) {
    showBrowserNotification(source, schedule);
    webTimers.delete(`${source.id}:${schedule.key}`);
    return;
  }
  state.handle = setTimeout(
    () => armBrowserTimer(source, schedule, state),
    Math.min(delay, MAX_WEB_TIMEOUT_MS),
  );
};

const reconcileBrowserNotifications = async (
  source: ReminderSource,
  schedules: ReminderSchedule[],
) => {
  clearRuntimeReminders(source);
  if (!(await hasNotificationPermission())) {
    return;
  }
  schedules.forEach((schedule) => {
    const key = `${source.id}:${schedule.key}`;
    const state: WebTimerState = { cancelled: false, handle: null };
    webTimers.set(key, state);
    armBrowserTimer(source, schedule, state);
  });
};

/** Shows "this is due soon" right away, once per session per reminder. */
const showImminent = async (
  source: ReminderSource,
  schedule: ReminderSchedule,
) => {
  const key = `${source.id}:${schedule.key}`;
  if (imminentShown.has(key)) {
    return;
  }
  imminentShown.add(key);
  if (!(await hasNotificationPermission())) {
    return;
  }

  if (Platform.OS === 'web') {
    const tauriNotifications = await loadTauriNotifications();
    if (tauriNotifications) {
      tauriNotifications.sendNotification({
        id: tauriNotificationId(source, schedule.key),
        title: schedule.title,
        body: schedule.body,
        extra: { source: source.id, ...schedule.data },
      });
    } else {
      showBrowserNotification(source, schedule);
    }
    return;
  }
  const notifications = await configureExpoNotifications();
  await notifications.scheduleNotificationAsync({
    identifier: `${source.id}:${schedule.key}`,
    content: {
      title: schedule.title,
      body: schedule.body,
      sound: 'default',
      data: { source: source.id, ...schedule.data },
    },
    trigger: null,
  });
};

const performReconciliation = async (
  source: ReminderSource,
  schedules: ReminderSchedule[],
) => {
  const imminent = schedules.filter((schedule) => schedule.imminent);
  const future = schedules.filter((schedule) => !schedule.imminent);
  await Promise.all(
    imminent.map((schedule) => showImminent(source, schedule)),
  );

  if (Platform.OS !== 'web') {
    await reconcileExpoNotifications(source, future);
    return;
  }
  const tauriNotifications = await loadTauriNotifications();
  if (tauriNotifications) {
    clearRuntimeReminders(source);
    await reconcileTauriNotifications(source, future, tauriNotifications);
    return;
  }
  await reconcileBrowserNotifications(source, future);
};

const reconcile = (
  source: ReminderSource,
  schedules: ReminderSchedule[],
): Promise<void> => {
  const next = reconciliationQueue.then(
    () => performReconciliation(source, schedules),
    () => performReconciliation(source, schedules),
  );
  reconciliationQueue = next.catch(() => undefined);
  return next;
};

export const reconcileMilestoneNotifications = (
  milestones: Milestone[],
  language: Language,
  from = new Date(),
): Promise<void> => {
  const schedules = buildMilestoneReminderSchedules(
    milestones,
    language,
    from,
  )
    .slice(0, MAX_SCHEDULES)
    .map((schedule) => ({
      key: schedule.key,
      fireDate: schedule.fireDate,
      title: schedule.title,
      body: schedule.body,
      data: {
        milestoneId: schedule.milestoneId,
        occurrenceDateKey: schedule.occurrenceDateKey,
      },
    }));
  return reconcile(MILESTONE_SOURCE, schedules);
};

export const reconcileTaskNotifications = (
  todos: Todo[],
  language: Language,
  from = new Date(),
): Promise<void> => {
  // Turned off: reconcile against nothing so reminders already handed to the
  // OS are cancelled rather than left to fire.
  const schedules = (isTaskRemindersEnabled()
    ? buildTaskReminderSchedules(
        todos,
        language,
        from,
        getTaskReminderLeadMinutes(),
      )
    : []
  )
    .slice(0, MAX_SCHEDULES)
    .map((schedule) => ({
      key: schedule.key,
      fireDate: schedule.fireDate,
      title: schedule.title,
      body: schedule.body,
      imminent: schedule.imminent,
      data: {
        todoId: schedule.todoId,
        dateKey: schedule.dateKey,
      },
    }));
  return reconcile(TASK_SOURCE, schedules);
};
