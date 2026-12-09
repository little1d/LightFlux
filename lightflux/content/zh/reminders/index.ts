import type { Translation } from '../../types';
export const reminders: Translation['reminders'] = {
  dueAt: (date, time) => `${date} ${time} 到期`,
  dueOn: (date) => `${date}到期`,
  settingTitle: '任务到期提醒',
  settingDescription: '在任务到期前提醒我；全天任务在当天 9:00 提醒。',
  leadTitle: '提前提醒',
  leadOption: (minutes) => `提前 ${minutes} 分钟`,
  permissionDenied: '系统没有授予通知权限，提醒未开启。',
};
