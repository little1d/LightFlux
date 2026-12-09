import type { StoreApi } from 'zustand';

import type { TodoStore } from '../todoStore';
import { INBOX_PROJECT_ID, Todo } from '../../types/todo';
import { emptyRichTextDocument } from '../../utils/richText';
import { normalizeEndTime, normalizeTaskTime } from '../../utils/taskTime';
import { milestoneState } from '../milestoneDomain';
import {
  byTodoOrder,
  collectTodoFamily,
  deleteTrashedTodoBranch,
  emptyTrashTodos,
  moveTodoBranchToProject,
  restoreTodoBranch,
  selectExpiredTrashIds,
  trashRetentionMs,
  todoState,
} from '../todoDomain';
import { createTaskEvent, deriveTaskEventsFromTodoDiff } from '../taskEventDomain';
import { makeId } from '../todoStorePersistence';

/** Task and trash mutations, kept apart from the store that hosts them. */


export type TaskActions = Pick<
  TodoStore,
  'addTodo' | 'toggleTodo' | 'updateTodo' | 'trashTodo' | 'trashTodos' | 'restoreTodo' | 'reorderTask' | 'moveTodoToProject' | 'deleteTodoPermanently' | 'emptyTrash' | 'purgeExpiredTrash'
>;

export const createTaskActions = (
  set: StoreApi<TodoStore>['setState'],
  get: StoreApi<TodoStore>['getState'],
): TaskActions => ({
  addTodo: (todo) => {
    const title = todo.title.trim();
    if (!title) {
      return undefined;
    }
    const newId = makeId();

    set((state) => {
      const timestamp = Date.now();
      const newTodo: Todo = {
        id: newId,
        title,
        completed: false,
        completedAt: null,
        createdAt: timestamp,
        updatedAt: timestamp,
        scheduledDate: todo.scheduledDate,
        scheduledTime: normalizeTaskTime(todo.scheduledTime),
        scheduledEndTime: normalizeEndTime(
          normalizeTaskTime(todo.scheduledTime),
          todo.scheduledEndTime,
        ),
        projectId: todo.projectId ?? INBOX_PROJECT_ID,
        milestoneId: todo.milestoneId ?? null,
        parentId: todo.parentId ?? null,
        priority: todo.priority ?? 'none',
        sortOrder: 0,
        trashedAt: null,
        content: todo.content ?? emptyRichTextDocument(),
      };
      const siblings = state.allTodos
        .filter(
          (item) =>
            item.trashedAt === null &&
            item.projectId === newTodo.projectId &&
            item.parentId === newTodo.parentId,
        )
        .sort(byTodoOrder);
      // A new task is appended to the end of its sibling list, matching the
      // shared workspace contract (`sortOrder: max + 1`). Only an explicit
      // insertAfterId anchor places it anywhere else.
      const anchorIndex = todo.insertAfterId
        ? siblings.findIndex((item) => item.id === todo.insertAfterId)
        : -1;
      const insertIndex =
        anchorIndex >= 0 ? anchorIndex + 1 : siblings.length;
      const reordered = [...siblings];
      reordered.splice(insertIndex, 0, newTodo);
      const orderById = new Map(
        reordered.map((item, index) => [item.id, index]),
      );
      const nextTodos = [
        ...state.allTodos.map((item) =>
          orderById.has(item.id)
            ? {
                ...item,
                sortOrder: orderById.get(item.id) ?? item.sortOrder,
                updatedAt: timestamp,
              }
            : item,
        ),
        {
          ...newTodo,
          sortOrder: orderById.get(newTodo.id) ?? 0,
        },
      ];

      return {
        ...todoState(nextTodos),
        taskEvents: [
          ...state.taskEvents,
          createTaskEvent(newTodo.id, 'created', timestamp, {
            scheduledDate: newTodo.scheduledDate,
            scheduledTime: newTodo.scheduledTime,
          }),
        ],
      };
    });

    return newId;
  },

  toggleTodo: (id) =>
    set((state) => {
      const target = state.allTodos.find((todo) => todo.id === id);
      if (!target) {
        return state;
      }
      const completed = !target.completed;
      const timestamp = Date.now();
      return {
        ...todoState(
          state.allTodos.map((todo) =>
            todo.id === id
              ? {
                  ...todo,
                  completed,
                  completedAt: completed ? timestamp : null,
                  updatedAt: timestamp,
                }
              : todo,
          ),
        ),
        taskEvents: [
          ...state.taskEvents,
          createTaskEvent(
            id,
            completed ? 'completed' : 'reopened',
            timestamp,
          ),
        ],
      };
    }),

  updateTodo: (id, changes) =>
    set((state) => {
      const target = state.allTodos.find((todo) => todo.id === id);
      if (!target) {
        return state;
      }
      const timestamp = Date.now();
      // Start and end are normalized together: an end without a start, or one
      // at or before it, is dropped rather than stored as an impossible range.
      const start =
        changes.scheduledTime === undefined
          ? target.scheduledTime
          : normalizeTaskTime(changes.scheduledTime);
      const end =
        changes.scheduledEndTime === undefined
          ? target.scheduledEndTime
          : changes.scheduledEndTime;
      const normalizedChanges = {
        ...changes,
        ...(changes.scheduledTime === undefined
          ? {}
          : { scheduledTime: start }),
        ...(changes.scheduledTime === undefined &&
        changes.scheduledEndTime === undefined
          ? {}
          : { scheduledEndTime: normalizeEndTime(start, end) }),
      };
      const scheduleChanged =
        (normalizedChanges.scheduledDate !== undefined &&
          normalizedChanges.scheduledDate !== target.scheduledDate) ||
        (normalizedChanges.scheduledTime !== undefined &&
          normalizedChanges.scheduledTime !== target.scheduledTime);
      return {
        ...todoState(
          state.allTodos.map((todo) =>
            todo.id === id
              ? { ...todo, ...normalizedChanges, updatedAt: timestamp }
              : todo,
          ),
        ),
        taskEvents: scheduleChanged
          ? [
              ...state.taskEvents,
              createTaskEvent(id, 'rescheduled', timestamp, {
                previousScheduledDate: target.scheduledDate,
                scheduledDate:
                  normalizedChanges.scheduledDate ??
                  target.scheduledDate,
                previousScheduledTime: target.scheduledTime,
                scheduledTime:
                  normalizedChanges.scheduledTime === undefined
                    ? target.scheduledTime
                    : normalizedChanges.scheduledTime,
              }),
            ]
          : state.taskEvents,
      };
    }),

  trashTodos: (ids) =>
    set((state) => {
      const activeTodos = state.allTodos.filter(
        (todo) => todo.trashedAt === null,
      );
      const activeIds = new Set(activeTodos.map((todo) => todo.id));
      const idsToTrash = collectTodoFamily(
        activeTodos,
        ids.filter((id) => activeIds.has(id)),
      );
      if (idsToTrash.size === 0) {
        return state;
      }
      const trashedAt = Date.now();
      const nextTodos = state.allTodos.map((todo) =>
        idsToTrash.has(todo.id)
          ? { ...todo, trashedAt, updatedAt: trashedAt }
          : todo,
      );
      return {
        ...todoState(nextTodos),
        taskEvents: [
          ...state.taskEvents,
          ...Array.from(idsToTrash).map((todoId) =>
            createTaskEvent(todoId, 'trashed', trashedAt),
          ),
        ],
      };
    }),

  trashTodo: (id) => get().trashTodos([id]),

  restoreTodo: (id) =>
    set((state) => {
      const timestamp = Date.now();
      const nextTodos = restoreTodoBranch(
        state.allTodos,
        id,
        timestamp,
      );
      return {
        ...todoState(nextTodos),
        taskEvents: [
          ...state.taskEvents,
          ...deriveTaskEventsFromTodoDiff(
            state.allTodos,
            nextTodos,
            timestamp,
          ).filter((event) => event.type === 'restored'),
        ],
      };
    }),

  reorderTask: (id, targetIndex) =>
    set((state) => {
      const dragged = state.allTodos.find((todo) => todo.id === id);
      if (!dragged || dragged.trashedAt !== null) {
        return state;
      }

      const siblings = state.allTodos
        .filter(
          (todo) =>
            todo.parentId === dragged.parentId &&
            todo.projectId === dragged.projectId &&
            todo.trashedAt === null,
        )
        .sort(byTodoOrder);
      const sourceIndex = siblings.findIndex((todo) => todo.id === id);
      const boundedTarget = Math.max(
        0,
        Math.min(targetIndex, siblings.length - 1),
      );

      if (sourceIndex < 0 || sourceIndex === boundedTarget) {
        return state;
      }

      const reordered = [...siblings];
      const [moved] = reordered.splice(sourceIndex, 1);
      reordered.splice(boundedTarget, 0, moved);
      const orderById = new Map(
        reordered.map((todo, index) => [todo.id, index]),
      );
      const timestamp = Date.now();
      return todoState(
        state.allTodos.map((todo) =>
          orderById.has(todo.id)
            ? {
                ...todo,
                sortOrder: orderById.get(todo.id) ?? todo.sortOrder,
                updatedAt: timestamp,
              }
            : todo,
        ),
      );
    }),

  moveTodoToProject: (id, projectId) =>
    set((state) =>
      todoState(
        moveTodoBranchToProject(
          state.allTodos,
          id,
          projectId,
          Date.now(),
        ),
      ),
    ),

  deleteTodoPermanently: (id) =>
    set((state) => {
      const nextTodos = deleteTrashedTodoBranch(
        state.allTodos,
        id,
        Date.now(),
      );
      const remainingIds = new Set(nextTodos.map((todo) => todo.id));
      return {
        ...todoState(nextTodos),
        taskEvents: state.taskEvents.filter((event) =>
          remainingIds.has(event.taskId),
        ),
      };
    }),

  emptyTrash: () =>
    set((state) => {
      const trashedMilestoneIds = new Set(
        state.trashedMilestones.map((milestone) => milestone.id),
      );
      const trashedTodoIds = new Set(
        state.allTodos
          .filter((todo) => todo.trashedAt !== null)
          .map((todo) => todo.id),
      );
      return {
        ...todoState(
          emptyTrashTodos(state.allTodos, Date.now()).map((todo) =>
            todo.milestoneId &&
            trashedMilestoneIds.has(todo.milestoneId)
              ? { ...todo, milestoneId: null, updatedAt: Date.now() }
              : todo,
          ),
        ),
        ...milestoneState(
          state.allMilestones.filter(
            (milestone) => milestone.trashedAt === null,
          ),
        ),
        taskEvents: state.taskEvents.filter(
          (event) => !trashedTodoIds.has(event.taskId),
        ),
      };
    }),

  // 永久删除在垃圾桶停留超过保留期的任务与里程碑；保留期为 null 时不清理。
  // 被删任务的统计事件一并清理；仍引用被删里程碑的任务把 milestoneId 置空。
  purgeExpiredTrash: () =>
    set((state) => {
      if (state.trashRetentionDays === null) {
        return state;
      }
      const now = Date.now();
      const maxAge = trashRetentionMs(state.trashRetentionDays);
      const expiredTodoIds = selectExpiredTrashIds(state.allTodos, now, maxAge);
      const expiredMilestoneIds = selectExpiredTrashIds(
        state.allMilestones,
        now,
        maxAge,
      );
      if (expiredTodoIds.size === 0 && expiredMilestoneIds.size === 0) {
        return state;
      }
      const nextTodos = state.allTodos
        .filter((todo) => !expiredTodoIds.has(todo.id))
        .map((todo) =>
          todo.milestoneId && expiredMilestoneIds.has(todo.milestoneId)
            ? { ...todo, milestoneId: null, updatedAt: now }
            : todo,
        );
      return {
        ...todoState(nextTodos),
        ...milestoneState(
          state.allMilestones.filter(
            (milestone) => !expiredMilestoneIds.has(milestone.id),
          ),
        ),
        taskEvents: state.taskEvents.filter(
          (event) => !expiredTodoIds.has(event.taskId),
        ),
      };
    }),
});
