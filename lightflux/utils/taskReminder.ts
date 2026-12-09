import { translations } from '../content';
import type { Language, Todo } from '../types/todo';
import { fromDateKey, toDateKey } from './date';

/**
 * When to remind about a task. A timed task reminds before its time; an
 * all-day task reminds at 09:00 that day. Everything is relative to `from`, so
 * the same rules drive the OS scheduler and the tests.
 */

export const TASK_REMINDER_LEAD_MINUTES = 30;
/** Options offered in Settings; the scheduler accepts any value. */
export const TASK_REMINDER_HORIZON_DAYS = 7;
export const ALL_DAY_REMINDER_HOUR = 9;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface TaskReminderSchedule {
  key: string;
  todoId: string;
  dateKey: string;
  scheduledTime: string | null;
  fireDate: Date;
  /**
   * True when the reminder moment has already passed but the task is not due
   * yet — the app was opened inside the lead window. Fired once, immediately.
   */
  imminent: boolean;
  title: string;
  body: string;
}

const dateText = (
  date: Date,
  dateKey: string,
  todayKey: string,
  tomorrowKey: string,
  language: Language,
): string => {
  const projects = translations[language].projects;
  if (dateKey === todayKey) {
    return projects.dueToday;
  }
  if (dateKey === tomorrowKey) {
    return projects.dueTomorrow;
  }
  return date.toLocaleDateString(language === 'zh' ? 'zh-CN' : 'en-US', {
    day: 'numeric',
    month: 'short',
  });
};

export const buildTaskReminderSchedules = (
  todos: Todo[],
  language: Language,
  from = new Date(),
  leadMinutes = TASK_REMINDER_LEAD_MINUTES,
): TaskReminderSchedule[] => {
  const labels = translations[language].reminders;
  const fromTime = from.getTime();
  const horizon = fromTime + TASK_REMINDER_HORIZON_DAYS * DAY_MS;
  const todayKey = toDateKey(from);
  const tomorrow = new Date(
    from.getFullYear(),
    from.getMonth(),
    from.getDate() + 1,
  );
  const tomorrowKey = toDateKey(tomorrow);

  const schedules = todos.flatMap((todo) => {
    if (todo.completed || todo.trashedAt !== null) {
      return [];
    }
    const date = fromDateKey(todo.scheduledDate);
    const year = date.getFullYear();
    const month = date.getMonth();
    const day = date.getDate();

    let dueDate: Date;
    let fireDate: Date;
    if (todo.scheduledTime) {
      const [hours, minutes] = todo.scheduledTime.split(':').map(Number);
      dueDate = new Date(year, month, day, hours, minutes);
      fireDate = new Date(year, month, day, hours, minutes - leadMinutes);
    } else {
      // All-day tasks are due at the end of their day; remind in the morning.
      dueDate = new Date(year, month, day, 23, 59);
      fireDate = new Date(year, month, day, ALL_DAY_REMINDER_HOUR, 0);
    }

    if (dueDate.getTime() <= fromTime || fireDate.getTime() > horizon) {
      return [];
    }
    const imminent = fireDate.getTime() <= fromTime;
    const text = dateText(date, todo.scheduledDate, todayKey, tomorrowKey, language);

    return [
      {
        key: `${todo.id}:${todo.scheduledDate}:${todo.scheduledTime ?? 'all-day'}`,
        todoId: todo.id,
        dateKey: todo.scheduledDate,
        scheduledTime: todo.scheduledTime,
        fireDate: imminent ? new Date(fromTime) : fireDate,
        imminent,
        title: todo.title,
        body: todo.scheduledTime
          ? labels.dueAt(text, todo.scheduledTime)
          : labels.dueOn(text),
      },
    ];
  });

  return schedules.sort(
    (left, right) =>
      left.fireDate.getTime() - right.fireDate.getTime() ||
      left.key.localeCompare(right.key),
  );
};
