/**
 * Renders agent proposals as readable before/after previews. Pure formatting:
 * it reads the command state it is given and never touches the store.
 */
import type {
  AgentExecutionResult,
  AgentOperationPreview,
  AgentProposal,
  TodoCommandState,
} from './types';
import type { MilestoneDateRule } from '../types/todo';

const previewText = (value: string) =>
  value.length > 120 ? `${value.slice(0, 117)}...` : value;

const dateRulePreview = (rule: MilestoneDateRule) =>
  rule.calendar === 'solar'
    ? `solar:${rule.year ?? '*'}-${rule.month}-${rule.day}:${rule.leapDayPolicy}`
    : `lunar:${rule.year ?? '*'}-${rule.month}-${rule.day}:${rule.isLeapMonth ? 'leap' : 'regular'}:${rule.missingLeapMonthPolicy}`;

const remindersPreview = (offsets: number[]) => offsets.join(',');

const projectPreview = (
  state: TodoCommandState,
  projectId: string | undefined,
) =>
  projectId
    ? (state.projects.find((project) => project.id === projectId)?.name ??
      projectId)
    : null;

const parentPreview = (
  state: TodoCommandState,
  parentId: string | null,
) =>
  parentId === null
    ? null
    : (state.todos.find((todo) => todo.id === parentId)?.title ?? parentId);

export const operationPreview = (
  source: TodoCommandState,
  result: AgentExecutionResult,
  operation: AgentProposal['operations'][number],
  index: number,
): AgentOperationPreview => {
  const operationResult = result.operations[index];
  const beforeTask =
    'taskId' in operation
      ? source.todos.find((todo) => todo.id === operation.taskId)
      : undefined;
  const afterTask =
    'taskId' in operation
      ? result.state.todos.find((todo) => todo.id === operation.taskId)
      : undefined;
  const beforeMilestone =
    'milestoneId' in operation
      ? source.milestones.find(
          (milestone) => milestone.id === operation.milestoneId,
        )
      : undefined;
  const afterMilestone =
    'milestoneId' in operation
      ? result.state.milestones.find(
          (milestone) => milestone.id === operation.milestoneId,
        )
      : undefined;
  const changes: AgentOperationPreview['changes'] = [];
  const addChange = (
    field: AgentOperationPreview['changes'][number]['field'],
    before: AgentOperationPreview['changes'][number]['before'],
    after: AgentOperationPreview['changes'][number]['after'],
  ) => {
    if (before !== after) {
      changes.push({ field, before, after });
    }
  };

  switch (operation.type) {
    case 'task.create':
      addChange('title', null, operation.title);
      addChange('scheduledDate', null, operation.scheduledDate);
      addChange('scheduledTime', null, operation.scheduledTime ?? null);
      addChange('priority', null, operation.priority ?? 'none');
      addChange(
        'project',
        null,
        projectPreview(result.state, afterTask?.projectId),
      );
      addChange(
        'parent',
        null,
        parentPreview(result.state, afterTask?.parentId ?? null),
      );
      break;
    case 'task.update':
      if (operation.changes.title !== undefined) {
        addChange('title', beforeTask?.title ?? null, operation.changes.title);
      }
      if (operation.changes.scheduledDate !== undefined) {
        addChange(
          'scheduledDate',
          beforeTask?.scheduledDate ?? null,
          operation.changes.scheduledDate,
        );
      }
      if (operation.changes.scheduledTime !== undefined) {
        addChange(
          'scheduledTime',
          beforeTask?.scheduledTime ?? null,
          operation.changes.scheduledTime,
        );
      }
      if (operation.changes.priority !== undefined) {
        addChange(
          'priority',
          beforeTask?.priority ?? null,
          operation.changes.priority,
        );
      }
      break;
    case 'task.set_completion':
      addChange(
        'completed',
        beforeTask?.completed ?? null,
        operation.completed,
      );
      break;
    case 'task.move':
      addChange(
        'scheduledDate',
        beforeTask?.scheduledDate ?? null,
        afterTask?.scheduledDate ?? null,
      );
      addChange(
        'project',
        projectPreview(source, beforeTask?.projectId),
        projectPreview(result.state, afterTask?.projectId),
      );
      addChange(
        'parent',
        parentPreview(source, beforeTask?.parentId ?? null),
        parentPreview(result.state, afterTask?.parentId ?? null),
      );
      if (operation.beforeTaskId || operation.afterTaskId) {
        const anchorId = operation.beforeTaskId ?? operation.afterTaskId ?? '';
        const anchor =
          result.state.todos.find((todo) => todo.id === anchorId)?.title ??
          anchorId;
        addChange(
          'position',
          null,
          `${operation.beforeTaskId ? 'before' : 'after'}:${anchor}`,
        );
      }
      break;
    case 'task.trash':
      addChange('trashed', false, true);
      break;
    case 'task.restore':
      addChange('trashed', true, false);
      break;
    case 'project.create': {
      const project = result.state.projects.find(
        (item) => item.id === operation.projectId,
      );
      addChange('title', null, project?.name ?? operation.name);
      addChange('color', null, project?.color ?? operation.color ?? null);
      break;
    }
    case 'project.update': {
      const before = source.projects.find(
        (project) => project.id === operation.projectId,
      )?.name;
      addChange('title', before ?? null, operation.name);
      break;
    }
    case 'milestone.create':
      addChange('title', null, operation.title);
      addChange('type', null, operation.milestoneType);
      addChange('dateRule', null, dateRulePreview(operation.dateRule));
      addChange('startYear', null, operation.startYear ?? null);
      addChange(
        'reminders',
        null,
        remindersPreview(operation.reminderOffsets ?? []),
      );
      if (operation.notes) {
        addChange('notes', null, previewText(operation.notes));
      }
      addChange('pinned', null, operation.pinned ?? false);
      break;
    case 'milestone.update':
      if (operation.changes.title !== undefined) {
        addChange(
          'title',
          beforeMilestone?.title ?? null,
          operation.changes.title,
        );
      }
      if (operation.changes.type !== undefined) {
        addChange(
          'type',
          beforeMilestone?.type ?? null,
          operation.changes.type,
        );
      }
      if (operation.changes.dateRule !== undefined) {
        addChange(
          'dateRule',
          beforeMilestone
            ? dateRulePreview(beforeMilestone.dateRule)
            : null,
          dateRulePreview(operation.changes.dateRule),
        );
      }
      if (operation.changes.startYear !== undefined) {
        addChange(
          'startYear',
          beforeMilestone?.startYear ?? null,
          operation.changes.startYear,
        );
      }
      if (operation.changes.reminderOffsets !== undefined) {
        addChange(
          'reminders',
          remindersPreview(beforeMilestone?.reminderOffsets ?? []),
          remindersPreview(operation.changes.reminderOffsets),
        );
      }
      if (operation.changes.notes !== undefined) {
        addChange(
          'notes',
          previewText(beforeMilestone?.notes ?? ''),
          previewText(operation.changes.notes),
        );
      }
      if (operation.changes.icon !== undefined) {
        addChange(
          'icon',
          beforeMilestone?.icon ?? null,
          operation.changes.icon,
        );
      }
      if (operation.changes.color !== undefined) {
        addChange(
          'color',
          beforeMilestone?.color ?? null,
          operation.changes.color,
        );
      }
      if (operation.changes.pinned !== undefined) {
        addChange(
          'pinned',
          beforeMilestone?.pinned ?? null,
          operation.changes.pinned,
        );
      }
      break;
    case 'milestone.archive':
      addChange(
        'archived',
        (beforeMilestone?.archivedAt ?? null) !== null,
        true,
      );
      break;
    case 'milestone.unarchive':
      addChange(
        'archived',
        (beforeMilestone?.archivedAt ?? null) !== null,
        false,
      );
      break;
    case 'milestone.restore':
      addChange('trashed', true, false);
      break;
    case 'milestone.trash':
      addChange('trashed', false, true);
      break;
  }

  return {
    operationId: operation.operationId,
    type: operation.type,
    target:
      afterTask?.title ??
      beforeTask?.title ??
      afterMilestone?.title ??
      beforeMilestone?.title ??
      ('name' in operation ? operation.name : ''),
    changes,
    affectedIds: [...operationResult.affectedIds],
  };
};
