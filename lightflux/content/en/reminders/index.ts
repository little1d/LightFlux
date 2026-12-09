import type { Translation } from '../../types';
export const reminders: Translation['reminders'] = {
  dueAt: (date, time) => `Due ${date} at ${time}`,
  dueOn: (date) => `Due ${date}`,
  settingTitle: 'Task reminders',
  settingDescription:
    'Notify me 30 minutes before a task is due. All-day tasks remind at 9:00.',
  permissionDenied: 'Notification permission was not granted, so reminders stay off.',
};
