/**
 * Task rules: projection, version checks, events, and the task mutation state
 * machine including project moves and trashed subtrees.
 */

import {
  httpError,
  isCurrentAppState,
  isDateKey,
  isTaskTime,
  PRIORITIES,
  randomUUID,
  requireId,
} from './common.mjs';
import { normalizeRichTextDocument } from './richtext.mjs';
import { requireMilestone } from './milestones.mjs';

const taskVersion = (task) => Number(task.updatedAt);

export const publicTask = (task, revision, includeContent = false) => ({
  id: task.id,
  title: task.title,
  completed: task.completed,
  completedAt: task.completedAt,
  createdAt: task.createdAt,
  updatedAt: task.updatedAt,
  scheduledDate: task.scheduledDate,
  scheduledTime: task.scheduledTime ?? null,
  scheduledEndTime: task.scheduledEndTime ?? null,
  projectId: task.projectId,
  milestoneId: task.milestoneId ?? null,
  parentId: task.parentId ?? null,
  priority: task.priority,
  sortOrder: task.sortOrder,
  trashedAt: task.trashedAt,
  version: taskVersion(task),
  workspaceRevision: revision,
  ...(includeContent ? { content: task.content } : {}),
});

const findTask = (state, taskId) =>
  state?.todos?.find((task) => task.id === taskId) ?? null;

export const requireTask = (state, taskId) => {
  const task = findTask(state, taskId);
  if (!task) {
    throw httpError(404, 'Task not found.');
  }
  return task;
};

const requireExpectedVersion = (task, value) => {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw httpError(400, 'expectedVersion must be a non-negative integer.');
  }
  if (taskVersion(task) !== value) {
    throw httpError(409, 'The task has changed.', {
      code: 'version_conflict',
      currentTask: publicTask(task, null),
    });
  }
};

const nextTimestamp = (task, now) =>
  Math.max(now, Number(task?.updatedAt ?? 0) + 1);

const appendEvent = (state, taskId, type, occurredAt, metadata) => {
  state.taskEvents = Array.isArray(state.taskEvents)
    ? state.taskEvents
    : [];
  state.taskEvents.push({
    id: randomUUID(),
    taskId,
    type,
    occurredAt,
    ...(metadata ? { metadata } : {}),
  });
};

const collectDescendantIds = (todos, rootId, trashed) => {
  const result = new Set([rootId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const task of todos) {
      if (
        (trashed === undefined ||
          (trashed ? task.trashedAt !== null : task.trashedAt === null)) &&
        task.parentId &&
        result.has(task.parentId) &&
        !result.has(task.id)
      ) {
        result.add(task.id);
        changed = true;
      }
    }
  }
  return result;
};

export const mutateTaskState = ({ action, body, state, taskId, now, allowInlineImages = false }) => {
  if (!isCurrentAppState(state)) {
    throw httpError(409, 'The Workspace state is not a supported V12 state.');
  }
  const stateTimestamp = Math.max(
    now,
    Number(state.updatedAt ?? 0) + 1,
  );

  if (action === 'task.create') {
    const title = String(body.title ?? '').trim();
    const projectId = String(body.projectId ?? 'inbox');
    if (!title) {
      throw httpError(400, 'Task title is required.');
    }
    if (!state.projects.some((project) => project.id === projectId)) {
      throw httpError(400, 'Project not found.');
    }
    const scheduledDate = String(body.scheduledDate ?? '');
    if (!isDateKey(scheduledDate)) {
      throw httpError(400, 'scheduledDate must use YYYY-MM-DD.');
    }
    const scheduledTime = body.scheduledTime ?? null;
    if (scheduledTime !== null && !isTaskTime(scheduledTime)) {
      throw httpError(400, 'scheduledTime must use HH:mm or null.');
    }
    const priority = body.priority ?? 'none';
    if (!PRIORITIES.has(priority)) {
      throw httpError(400, 'Task priority is invalid.');
    }
    const parentId =
      body.parentId === undefined || body.parentId === null
        ? null
        : requireId(body.parentId, 'Parent task ID');
    const parent = parentId ? requireTask(state, parentId) : null;
    if (parent && parent.trashedAt !== null) {
      throw httpError(409, 'Restore the parent task before adding a subtask.');
    }
    if (parent && parent.projectId !== projectId) {
      throw httpError(400, 'A subtask must use its parent Project.');
    }
    const milestoneId =
      body.milestoneId === undefined || body.milestoneId === null
        ? null
        : requireId(body.milestoneId, 'Milestone ID');
    const milestone = milestoneId
      ? requireMilestone(state, milestoneId)
      : null;
    if (milestone && milestone.trashedAt !== null) {
      throw httpError(409, 'Restore the milestone before assigning it.');
    }
    const content =
      body.content === undefined
        ? { type: 'doc', content: [{ type: 'paragraph' }] }
        : normalizeRichTextDocument(body.content, allowInlineImages);
    const siblingSortOrder = Math.max(
      -1,
      ...state.todos
        .filter(
          (candidate) =>
            candidate.trashedAt === null &&
            candidate.projectId === projectId &&
            (candidate.parentId ?? null) === parentId,
        )
        .map((candidate) => Number(candidate.sortOrder) || 0),
    );
    const task = {
      id: body.generatedTaskId,
      title,
      completed: false,
      completedAt: null,
      createdAt: stateTimestamp,
      updatedAt: stateTimestamp,
      scheduledDate,
      scheduledTime,
      scheduledEndTime: null,
      projectId,
      milestoneId,
      parentId,
      priority,
      sortOrder: siblingSortOrder + 1,
      trashedAt: null,
      content,
    };
    state.todos.push(task);
    appendEvent(state, task.id, 'created', stateTimestamp, {
      scheduledDate,
      scheduledTime,
    });
    state.updatedAt = stateTimestamp;
    return task;
  }

  const task = requireTask(state, taskId);
  requireExpectedVersion(task, body.expectedVersion);
  if (
    task.trashedAt !== null &&
    action !== 'task.restore' &&
    action !== 'task.delete'
  ) {
    throw httpError(409, 'Restore the task before changing it.');
  }
  const timestamp = nextTimestamp(task, stateTimestamp);

  if (action === 'task.update') {
    const changes = body.changes;
    if (!changes || typeof changes !== 'object' || Array.isArray(changes)) {
      throw httpError(400, 'Task changes are required.');
    }
    const allowedChanges = new Set([
      'content',
      'milestoneId',
      'parentId',
      'priority',
      'projectId',
      'scheduledDate',
      'scheduledTime',
      'title',
    ]);
    if (
      Object.keys(changes).length === 0 ||
      Object.keys(changes).some((key) => !allowedChanges.has(key))
    ) {
      throw httpError(400, 'Task changes contain unsupported fields.');
    }
    if (changes.title !== undefined) {
      const title = String(changes.title).trim();
      if (!title) throw httpError(400, 'Task title cannot be empty.');
      task.title = title;
    }
    const previousScheduledDate = task.scheduledDate;
    const previousScheduledTime = task.scheduledTime ?? null;
    if (changes.scheduledDate !== undefined) {
      if (!isDateKey(changes.scheduledDate)) {
        throw httpError(400, 'scheduledDate must use YYYY-MM-DD.');
      }
      task.scheduledDate = changes.scheduledDate;
    }
    if (changes.scheduledTime !== undefined) {
      if (
        changes.scheduledTime !== null &&
        !isTaskTime(changes.scheduledTime)
      ) {
        throw httpError(400, 'scheduledTime must use HH:mm or null.');
      }
      task.scheduledTime = changes.scheduledTime;
    }
    if (
      previousScheduledDate !== task.scheduledDate ||
      previousScheduledTime !== (task.scheduledTime ?? null)
    ) {
      appendEvent(state, task.id, 'rescheduled', timestamp, {
        previousScheduledDate,
        scheduledDate: task.scheduledDate,
        previousScheduledTime,
        scheduledTime: task.scheduledTime ?? null,
      });
    }
    if (changes.priority !== undefined) {
      if (!PRIORITIES.has(changes.priority)) {
        throw httpError(400, 'Task priority is invalid.');
      }
      task.priority = changes.priority;
    }
    let nextProjectId =
      changes.projectId === undefined ? task.projectId : changes.projectId;
    let nextParentId =
      changes.parentId === undefined ? task.parentId : changes.parentId;
    if (nextParentId !== null && typeof nextParentId !== 'string') {
      throw httpError(400, 'parentId must be a task ID or null.');
    }
    const branchIds = collectDescendantIds(
      state.todos,
      task.id,
      false,
    );
    if (
      changes.parentId === undefined &&
      changes.projectId !== undefined &&
      nextParentId &&
      findTask(state, nextParentId)?.projectId !== nextProjectId
    ) {
      nextParentId = null;
    }
    if (nextParentId) {
      if (branchIds.has(nextParentId)) {
        throw httpError(400, 'A task cannot be its own descendant.');
      }
      const parent = requireTask(state, nextParentId);
      if (parent.trashedAt !== null) {
        throw httpError(409, 'Restore the parent task before reparenting.');
      }
      if (
        changes.projectId !== undefined &&
        changes.projectId !== parent.projectId
      ) {
        throw httpError(400, 'A subtask must use its parent Project.');
      }
      nextProjectId = parent.projectId;
    }
    if (
      !state.projects.some((project) => project.id === nextProjectId)
    ) {
      throw httpError(400, 'Project not found.');
    }
    if (nextProjectId !== task.projectId) {
      const branchIds = collectDescendantIds(
        state.todos,
        task.id,
        false,
      );
      for (const branchTask of state.todos) {
        if (branchIds.has(branchTask.id)) {
          branchTask.projectId = nextProjectId;
          branchTask.updatedAt = timestamp;
        }
      }
    }
    task.parentId = nextParentId;
    if (changes.milestoneId !== undefined) {
      if (changes.milestoneId === null) {
        task.milestoneId = null;
      } else {
        const milestone = requireMilestone(
          state,
          requireId(changes.milestoneId, 'Milestone ID'),
        );
        if (milestone.trashedAt !== null) {
          throw httpError(409, 'Restore the milestone before assigning it.');
        }
        task.milestoneId = milestone.id;
      }
    }
    if (changes.content !== undefined) {
      task.content = normalizeRichTextDocument(changes.content, allowInlineImages);
    }
    task.updatedAt = timestamp;
  } else if (action === 'task.complete' || action === 'task.reopen') {
    const completed = action === 'task.complete';
    if (task.completed !== completed) {
      task.completed = completed;
      task.completedAt = completed ? timestamp : null;
      task.updatedAt = timestamp;
      appendEvent(
        state,
        task.id,
        completed ? 'completed' : 'reopened',
        timestamp,
      );
    }
  } else if (action === 'task.trash') {
    const branchIds = collectDescendantIds(state.todos, task.id, false);
    for (const branchTask of state.todos) {
      if (branchIds.has(branchTask.id) && branchTask.trashedAt === null) {
        branchTask.trashedAt = timestamp;
        branchTask.updatedAt = timestamp;
        appendEvent(state, branchTask.id, 'trashed', timestamp);
      }
    }
  } else if (action === 'task.delete') {
    if (task.trashedAt === null) {
      throw httpError(409, 'Trash the task before deleting it.');
    }
    const branchIds = collectDescendantIds(state.todos, task.id, true);
    state.todos = state.todos
      .filter((branchTask) => !branchIds.has(branchTask.id))
      .map((branchTask) =>
        branchTask.parentId && branchIds.has(branchTask.parentId)
          ? { ...branchTask, parentId: null }
          : branchTask,
      );
    state.taskEvents = state.taskEvents.filter(
      (event) => !branchIds.has(event.taskId),
    );
  } else if (action === 'task.restore') {
    if (task.trashedAt !== null) {
      const branchIds = collectDescendantIds(state.todos, task.id, true);
      const parent = task.parentId
        ? state.todos.find((candidate) => candidate.id === task.parentId)
        : null;
      // A task moved to another Project leaves its trashed descendants behind;
      // restoring one of them must not create a cross-Project parent link.
      const projectWillMatch =
        !parent ||
        parent.projectId === task.projectId ||
        branchIds.has(parent.id);
      const parentWillBeActive =
        !parent ||
        parent.trashedAt === null ||
        branchIds.has(parent.id);
      for (const branchTask of state.todos) {
        if (branchIds.has(branchTask.id)) {
          if (branchTask.id === task.id && (!parentWillBeActive || !projectWillMatch)) {
            branchTask.parentId = null;
          }
          branchTask.trashedAt = null;
          branchTask.updatedAt = timestamp;
          appendEvent(state, branchTask.id, 'restored', timestamp);
        }
      }
    }
  } else {
    throw httpError(400, 'Unsupported task action.');
  }

  state.updatedAt = Math.max(Number(state.updatedAt ?? 0) + 1, timestamp);
  return task;
};
