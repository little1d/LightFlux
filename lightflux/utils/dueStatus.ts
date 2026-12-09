import { translations } from '../content';
import type { Language } from '../types/todo';
import { fromDateKey } from './date';

/**
 * How near a task's date is. Cards and the reminder scheduler both read this,
 * so the label and the notification never disagree about what "soon" means.
 */
export type DueStatus = 'overdue' | 'today' | 'tomorrow' | 'soon' | 'later';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole calendar days from `today` to `dateKey`; negative when past. */
export const daysUntil = (dateKey: string, today: string): number => {
  const target = fromDateKey(dateKey);
  const start = fromDateKey(today);
  return Math.round((target.getTime() - start.getTime()) / DAY_MS);
};

export const dueStatus = (dateKey: string, today: string): DueStatus => {
  const days = daysUntil(dateKey, today);
  if (days < 0) {
    return 'overdue';
  }
  if (days === 0) {
    return 'today';
  }
  if (days === 1) {
    return 'tomorrow';
  }
  if (days <= 3) {
    return 'soon';
  }
  return 'later';
};

/** Short label for a card: "逾期", "今天", "明天", or a date like "12/10". */
export const dueCardLabel = (
  dateKey: string,
  today: string,
  language: Language,
): { status: DueStatus; text: string } => {
  const status = dueStatus(dateKey, today);
  const labels = translations[language].projects;
  if (status === 'overdue') {
    return { status, text: labels.dueOverdue };
  }
  if (status === 'today') {
    return { status, text: labels.dueToday };
  }
  if (status === 'tomorrow') {
    return { status, text: labels.dueTomorrow };
  }
  return {
    status,
    text: fromDateKey(dateKey).toLocaleDateString(
      language === 'zh' ? 'zh-CN' : 'en-US',
      { day: 'numeric', month: 'short' },
    ),
  };
};
