import { describe, expect, it } from 'vitest';

import type { Todo } from '../types/todo';
import { buildTaskReminderSchedules } from '../utils/taskReminder';

const from = new Date(2026, 11, 9, 10, 0);

const task = (overrides: Partial<Todo> & { scheduledDate: string }): Todo =>
  ({
    id: 'task-1',
    title: '发布周报',
    completed: false,
    completedAt: null,
    createdAt: 0,
    updatedAt: 0,
    scheduledTime: null,
    projectId: 'inbox',
    milestoneId: null,
    parentId: null,
    priority: 'none',
    sortOrder: 0,
    trashedAt: null,
    content: { type: 'doc', content: [{ type: 'paragraph' }] },
    ...overrides,
  }) as Todo;

describe('buildTaskReminderSchedules', () => {
  it('reminds 30 minutes before a timed task', () => {
    const [schedule] = buildTaskReminderSchedules(
      [task({ scheduledDate: '2026-12-09', scheduledTime: '14:30' })],
      'zh',
      from,
    );
    expect(schedule.fireDate).toEqual(new Date(2026, 11, 9, 14, 0));
    expect(schedule.imminent).toBe(false);
    expect(schedule.body).toBe('今天 14:30 到期');
    expect(schedule.key).toBe('task-1:2026-12-09:14:30');
  });

  it('fires immediately when opened inside the lead window', () => {
    const [schedule] = buildTaskReminderSchedules(
      [task({ scheduledDate: '2026-12-09', scheduledTime: '10:15' })],
      'zh',
      from,
    );
    expect(schedule.imminent).toBe(true);
    expect(schedule.fireDate.getTime()).toBe(from.getTime());
  });

  it('reminds all-day tasks at 09:00', () => {
    const [schedule] = buildTaskReminderSchedules(
      [task({ scheduledDate: '2026-12-10' })],
      'zh',
      from,
    );
    expect(schedule.fireDate).toEqual(new Date(2026, 11, 10, 9, 0));
    expect(schedule.body).toBe('明天到期');
  });

  it('labels later days with their date', () => {
    const [schedule] = buildTaskReminderSchedules(
      [task({ scheduledDate: '2026-12-14', scheduledTime: '09:00' })],
      'en',
      from,
    );
    expect(schedule.body).toBe('Due Dec 14 at 09:00');
  });

  it('skips completed, trashed and already due tasks', () => {
    expect(
      buildTaskReminderSchedules(
        [
          task({ id: 'a', scheduledDate: '2026-12-09', scheduledTime: '14:00', completed: true }),
          task({ id: 'b', scheduledDate: '2026-12-09', scheduledTime: '14:00', trashedAt: from.getTime() }),
          task({ id: 'c', scheduledDate: '2026-12-09', scheduledTime: '09:00' }),
          task({ id: 'd', scheduledDate: '2026-12-08' }),
        ],
        'zh',
        from,
      ),
    ).toEqual([]);
  });

  it('ignores tasks beyond the horizon', () => {
    expect(
      buildTaskReminderSchedules(
        [task({ scheduledDate: '2026-12-17', scheduledTime: '12:00' })],
        'zh',
        from,
      ),
    ).toEqual([]);
  });

  it('uses a configurable lead time', () => {
    const [schedule] = buildTaskReminderSchedules(
      [task({ scheduledDate: '2026-12-09', scheduledTime: '14:30' })],
      'zh',
      from,
      10,
    );
    expect(schedule.fireDate).toEqual(new Date(2026, 11, 9, 14, 20));
  });

  it('handles a lead time that crosses back over midnight', () => {
    const [schedule] = buildTaskReminderSchedules(
      [task({ scheduledDate: '2026-12-10', scheduledTime: '00:10' })],
      'zh',
      from,
      30,
    );
    expect(schedule.fireDate).toEqual(new Date(2026, 11, 9, 23, 40));
  });

  it('sorts by fire time', () => {
    const schedules = buildTaskReminderSchedules(
      [
        task({ id: 'late', scheduledDate: '2026-12-10', scheduledTime: '18:00' }),
        task({ id: 'soon', scheduledDate: '2026-12-09', scheduledTime: '15:00' }),
      ],
      'zh',
      from,
    );
    expect(schedules.map((schedule) => schedule.todoId)).toEqual(['soon', 'late']);
  });
});
