import React, { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { create } from 'zustand';

import {
  clearRuntimeMilestoneNotifications,
  reconcileMilestoneNotifications,
} from '../services/milestoneNotifications';
import {
  createAppStateBackup,
  loadAppState,
  parseAppStateBackup,
  saveAppState,
  saveLocalAppState,
} from '../services/todoStorage';
import {
  DEFAULT_HIDDEN_NAVIGATION_ITEM_IDS,
  DEFAULT_TRASH_RETENTION_DAYS,
  TrashRetentionDays,
  Profile,
  defaultAvatarSeed,
  isAvatarImage,
  INBOX_PROJECT_ID,
  NAVIGATION_ITEM_IDS,
  Language,
  Milestone,
  MilestoneUpdate,
  NavigationItemId,
  OptionalNavigationItemId,
  NewMilestone,
  NewTodo,
  PersistedAppState,
  Project,
  ProjectPlacement,
  TaskEvent,
  Todo,
  TodoUpdate,
} from '../types/todo';
import { emptyRichTextDocument } from '../utils/richText';
import {
  isValidMilestoneDateRule,
  isValidMilestoneStartYear,
  normalizeReminderOffsets,
} from '../utils/milestoneDate';
import { normalizeTaskTime } from '../utils/taskTime';
import {
  MILESTONE_TYPE_THEME,
  milestoneState,
} from './milestoneDomain';
import {
  byTodoOrder,
  collectTodoFamily,
  deleteTrashedTodoBranch,
  emptyTrashTodos,
  moveTodoBranchToProject,
  reorderList,
  restoreTodoBranch,
  selectExpiredTrashIds,
  trashRetentionMs,
  todoState,
} from './todoDomain';
import {
  createTaskEvent,
  deriveTaskEventsFromTodoDiff,
} from './taskEventDomain';

const PROJECT_COLORS = [
  '#8B7EFF',
  '#55B9A5',
  '#EEA45E',
  '#6EA7E8',
  '#DD7C91',
];

interface TodoStore {
  localAutomation?: PersistedAppState['localAutomation'];
  language: Language;
  allTodos: Todo[];
  todos: Todo[];
  trashedTodos: Todo[];
  projects: Project[];
  taskEvents: TaskEvent[];
  analyticsStartedAt: number;
  allMilestones: Milestone[];
  milestones: Milestone[];
  archivedMilestones: Milestone[];
  trashedMilestones: Milestone[];
  navigationOrder: NavigationItemId[];
  hiddenNavigationItems: OptionalNavigationItemId[];
  trashRetentionDays: TrashRetentionDays;
  profile: Profile;
  isHydrated: boolean;
  persistenceReady: boolean;
  persistenceErrorAt: number | null;
  hydrationStarted: boolean;
  hydrate: () => Promise<void>;
  clearPersistenceError: () => void;
  setLanguage: React.Dispatch<React.SetStateAction<Language>>;
  addTodo: (todo: NewTodo) => string | undefined;
  toggleTodo: (id: string) => void;
  updateTodo: (id: string, changes: TodoUpdate) => void;
  trashTodo: (id: string) => void;
  trashTodos: (ids: string[]) => void;
  restoreTodo: (id: string) => void;
  reorderTask: (id: string, targetIndex: number) => void;
  moveTodoToProject: (id: string, projectId: string) => void;
  deleteTodoPermanently: (id: string) => void;
  emptyTrash: () => void;
  addProject: (name: string, placement?: ProjectPlacement) => string;
  reorderNavigationItem: (
    id: NavigationItemId,
    targetIndex: number,
  ) => void;
  setNavigationItemVisible: (
    id: OptionalNavigationItemId,
    visible: boolean,
  ) => void;
  renameProject: (id: string, name: string) => void;
  deleteProject: (id: string) => void;
  reorderProject: (id: string, targetIndex: number) => void;
  purgeExpiredTrash: () => void;
  setTrashRetentionDays: (days: TrashRetentionDays) => void;
  /** Draws a new pixel avatar. Has no visible effect while a photo is set. */
  shuffleAvatar: () => void;
  /** Sets a processed photo (see services/avatarImage.ts), or null to remove it. */
  setAvatarImage: (image: string | null) => void;
  addMilestone: (milestone: NewMilestone) => string | null;
  updateMilestone: (id: string, changes: MilestoneUpdate) => void;
  archiveMilestone: (id: string) => void;
  unarchiveMilestone: (id: string) => void;
  trashMilestone: (id: string) => void;
  restoreMilestone: (id: string) => void;
  deleteMilestonePermanently: (id: string) => void;
}

const makeId = (): string =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const createInboxProject = (
  language: Language,
  timestamp = Date.now(),
): Project => ({
  id: INBOX_PROJECT_ID,
  name: language === 'en' ? 'Inbox' : '收件箱',
  color: '#8B7EFF',
  createdAt: timestamp,
  kind: 'inbox',
  sortOrder: 0,
});

export const persistedStoreSlice = (state: PersistedAppState) => ({
  localAutomation: state.localAutomation,
  language: state.language,
  ...todoState(state.todos),
  projects: state.projects,
  taskEvents: state.taskEvents,
  analyticsStartedAt: state.analyticsStartedAt,
  ...milestoneState(state.milestones),
  navigationOrder: state.navigationOrder,
  hiddenNavigationItems: state.hiddenNavigationItems,
  trashRetentionDays: state.trashRetentionDays,
  profile: state.profile,
});

let hydrationPromise: Promise<void> | null = null;

export const useTodoStore = create<TodoStore>((set, get) => ({
  language: 'zh',
  ...todoState([]),
  projects: [createInboxProject('zh')],
  taskEvents: [],
  analyticsStartedAt: Date.now(),
  ...milestoneState([]),
  navigationOrder: [...NAVIGATION_ITEM_IDS],
  hiddenNavigationItems: [...DEFAULT_HIDDEN_NAVIGATION_ITEM_IDS],
  trashRetentionDays: DEFAULT_TRASH_RETENTION_DAYS,
  profile: { avatarSeed: defaultAvatarSeed(Date.now()), avatarImage: null },
  isHydrated: false,
  persistenceReady: false,
  persistenceErrorAt: null,
  hydrationStarted: false,

  hydrate: () => {
    if (hydrationPromise) {
      return hydrationPromise;
    }

    set({ hydrationStarted: true });
    hydrationPromise = (async () => {
      try {
        const state = await loadAppState();
        if (state) {
          set(persistedStoreSlice(state));
        }
        set({ isHydrated: true, persistenceReady: true });
      } catch (error) {
        console.warn('Unable to load LightFlux data.', error);
        set({
          isHydrated: true,
          persistenceErrorAt: Date.now(),
          persistenceReady: false,
        });
      }
    })();
    return hydrationPromise;
  },

  clearPersistenceError: () => set({ persistenceErrorAt: null }),

  setLanguage: (value) =>
    set((state) => ({
      language:
        typeof value === 'function' ? value(state.language) : value,
    })),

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
      const normalizedChanges =
        changes.scheduledTime === undefined
          ? changes
          : {
              ...changes,
              scheduledTime: normalizeTaskTime(changes.scheduledTime),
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

  addProject: (name, placement) => {
    const id = makeId();
    set((state) => {
      const newProject: Project = {
        id,
        name: name.trim(),
        color:
          PROJECT_COLORS[state.projects.length % PROJECT_COLORS.length],
        createdAt: Date.now(),
        kind: 'standard',
        sortOrder:
          Math.max(
            0,
            ...state.projects.map((project) => project.sortOrder),
          ) + 1,
      };

      if (!placement) {
        return { projects: [...state.projects, newProject] };
      }

      const ordered = [...state.projects].sort(
        (a, b) =>
          a.sortOrder - b.sortOrder || a.createdAt - b.createdAt,
      );
      const anchorIndex = ordered.findIndex(
        (project) => project.id === placement.anchorProjectId,
      );
      const insertIndex =
        anchorIndex < 0
          ? ordered.length
          : anchorIndex + (placement.position === 'after' ? 1 : 0);
      ordered.splice(insertIndex, 0, newProject);

      return {
        projects: ordered.map((project, index) => ({
          ...project,
          sortOrder: index,
        })),
      };
    });
    return id;
  },

  renameProject: (id, name) => {
    const normalizedName = name.trim();
    if (!normalizedName) {
      return;
    }

    set((state) => ({
      projects: state.projects.map((project) =>
        project.id === id ? { ...project, name: normalizedName } : project,
      ),
    }));
  },

  reorderNavigationItem: (id, targetIndex) =>
    set((state) => {
      const navigationOrder = reorderList(
        state.navigationOrder,
        id,
        targetIndex,
      );
      if (navigationOrder === state.navigationOrder) {
        return state;
      }
      return { navigationOrder };
    }),

  setNavigationItemVisible: (id, visible) =>
    set((state) => {
      const isHidden = state.hiddenNavigationItems.includes(id);
      if (visible === !isHidden) {
        return state;
      }

      return {
        hiddenNavigationItems: visible
          ? state.hiddenNavigationItems.filter((item) => item !== id)
          : [...state.hiddenNavigationItems, id],
      };
    }),

  deleteProject: (id) =>
    set((state) => {
      const project = state.projects.find((item) => item.id === id);
      if (!project || project.kind === 'inbox') {
        return state;
      }
      const inboxProjectId =
        state.projects.find((item) => item.kind === 'inbox')?.id ??
        INBOX_PROJECT_ID;
      return {
        projects: state.projects.filter((item) => item.id !== id),
        ...todoState(
          state.allTodos.map((todo) =>
            todo.projectId === id
              ? {
                  ...todo,
                  projectId: inboxProjectId,
                  updatedAt: Date.now(),
                }
              : todo,
          ),
        ),
      };
    }),

  // 拖拽项目卡片后重排分组顺序，并把新顺序写回 sortOrder。
  reorderProject: (id, targetIndex) =>
    set((state) => {
      const ordered = [...state.projects].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.createdAt - b.createdAt,
      );
      const source = ordered.find((project) => project.id === id);
      if (!source) {
        return state;
      }
      const reordered = reorderList(ordered, source, targetIndex);
      if (reordered === ordered) {
        return state;
      }
      return {
        projects: reordered.map((project, index) => ({
          ...project,
          sortOrder: index,
        })),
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

  setTrashRetentionDays: (days) => set({ trashRetentionDays: days }),

  shuffleAvatar: () =>
    set((state) => ({
      profile: { ...state.profile, avatarSeed: Math.random().toString(36).slice(2, 12) },
    })),

  setAvatarImage: (image) => {
    if (image !== null && !isAvatarImage(image)) return;
    set((state) => ({ profile: { ...state.profile, avatarImage: image } }));
  },

  addMilestone: (milestone) => {
    const title = milestone.title.trim();
    const startYear = milestone.startYear ?? null;
    if (
      !title ||
      !isValidMilestoneDateRule(milestone.dateRule) ||
      !isValidMilestoneStartYear(startYear)
    ) {
      return null;
    }
    const id = makeId();
    const timestamp = Date.now();
    const theme = MILESTONE_TYPE_THEME[milestone.type];
    const nextMilestone: Milestone = {
      id,
      title,
      type: milestone.type,
      dateRule: milestone.dateRule,
      startYear,
      reminderOffsets: normalizeReminderOffsets(
        milestone.reminderOffsets ?? [],
      ),
      notes: milestone.notes?.trim() ?? '',
      icon: milestone.icon ?? theme.icon,
      color: milestone.color ?? theme.color,
      pinned: milestone.pinned ?? false,
      archivedAt: null,
      trashedAt: null,
      createdAt: timestamp,
      updatedAt: timestamp,
      revision: 1,
    };
    set((state) =>
      milestoneState([...state.allMilestones, nextMilestone]),
    );
    return id;
  },

  updateMilestone: (id, changes) =>
    set((state) =>
      milestoneState(
        state.allMilestones.map((milestone) => {
          if (milestone.id !== id || milestone.trashedAt !== null) {
            return milestone;
          }
          if (
            changes.dateRule &&
            !isValidMilestoneDateRule(changes.dateRule)
          ) {
            return milestone;
          }
          if (
            changes.startYear !== undefined &&
            !isValidMilestoneStartYear(changes.startYear)
          ) {
            return milestone;
          }
          const title =
            changes.title === undefined
              ? milestone.title
              : changes.title.trim();
          if (!title) {
            return milestone;
          }
          return {
            ...milestone,
            ...changes,
            title,
            notes:
              changes.notes === undefined
                ? milestone.notes
                : changes.notes.trim(),
            reminderOffsets:
              changes.reminderOffsets === undefined
                ? milestone.reminderOffsets
                : normalizeReminderOffsets(changes.reminderOffsets),
            updatedAt: Date.now(),
            revision: milestone.revision + 1,
          };
        }),
      ),
    ),

  archiveMilestone: (id) =>
    set((state) =>
      milestoneState(
        state.allMilestones.map((milestone) =>
          milestone.id === id && milestone.trashedAt === null
            ? {
                ...milestone,
                archivedAt: Date.now(),
                updatedAt: Date.now(),
                revision: milestone.revision + 1,
              }
            : milestone,
        ),
      ),
    ),

  unarchiveMilestone: (id) =>
    set((state) =>
      milestoneState(
        state.allMilestones.map((milestone) =>
          milestone.id === id && milestone.trashedAt === null
            ? {
                ...milestone,
                archivedAt: null,
                updatedAt: Date.now(),
                revision: milestone.revision + 1,
              }
            : milestone,
        ),
      ),
    ),

  trashMilestone: (id) =>
    set((state) =>
      milestoneState(
        state.allMilestones.map((milestone) =>
          milestone.id === id && milestone.trashedAt === null
            ? {
                ...milestone,
                trashedAt: Date.now(),
                updatedAt: Date.now(),
                revision: milestone.revision + 1,
              }
            : milestone,
        ),
      ),
    ),

  restoreMilestone: (id) =>
    set((state) =>
      milestoneState(
        state.allMilestones.map((milestone) =>
          milestone.id === id && milestone.trashedAt !== null
            ? {
                ...milestone,
                trashedAt: null,
                updatedAt: Date.now(),
                revision: milestone.revision + 1,
              }
            : milestone,
        ),
      ),
    ),

  deleteMilestonePermanently: (id) =>
    set((state) => ({
      ...milestoneState(
        state.allMilestones.filter(
          (milestone) =>
            milestone.id !== id || milestone.trashedAt === null,
        ),
      ),
      ...todoState(
        state.allTodos.map((todo) =>
          todo.milestoneId === id
            ? { ...todo, milestoneId: null, updatedAt: Date.now() }
            : todo,
        ),
      ),
    })),
}));

export const persistedState = (state: TodoStore): PersistedAppState => ({
  ...(state.localAutomation ? { localAutomation: state.localAutomation } : {}),
  schemaVersion: 12,
  updatedAt: Date.now(),
  analyticsStartedAt: state.analyticsStartedAt,
  language: state.language,
  navigationOrder: state.navigationOrder,
  hiddenNavigationItems: state.hiddenNavigationItems,
  trashRetentionDays: state.trashRetentionDays,
  profile: state.profile,
  todos: state.allTodos,
  projects: state.projects,
  milestones: state.allMilestones,
  taskEvents: state.taskEvents,
});

export const flushAppState = async (): Promise<void> => {
  const state = useTodoStore.getState();
  if (!state.isHydrated || !state.persistenceReady) {
    return;
  }
  await saveAppState(persistedState(state));
};

export const exportAppStateBackup = async (): Promise<string> => {
  const store = useTodoStore.getState();
  await store.hydrate();
  const state = useTodoStore.getState();
  if (!state.persistenceReady) {
    throw new Error('Local data is not ready for backup.');
  }
  const persisted = persistedState(state);
  return createAppStateBackup(persisted);
};

export const restoreAppStateBackup = async (
  rawBackup: string,
): Promise<void> => {
  const imported = parseAppStateBackup(rawBackup);
  if (!imported) {
    throw new Error('The selected file is not a valid LightFlux backup.');
  }
  const wasReady = useTodoStore.getState().persistenceReady;
  useTodoStore.setState({ persistenceReady: false });
  try {
    await saveLocalAppState(imported);
  } catch (error) {
    useTodoStore.setState({ persistenceReady: wasReady, persistenceErrorAt: Date.now() });
    throw error;
  }
  useTodoStore.setState({
    ...persistedStoreSlice(imported),
    isHydrated: true,
    persistenceErrorAt: null,
    persistenceReady: true,
  });
};

export const TodoProvider = ({ children }: { children: React.ReactNode }) => {
  const hydrate = useTodoStore((state) => state.hydrate);
  const language = useTodoStore((state) => state.language);
  const allTodos = useTodoStore((state) => state.allTodos);
  const projects = useTodoStore((state) => state.projects);
  const taskEvents = useTodoStore((state) => state.taskEvents);
  const localAutomation = useTodoStore((state) => state.localAutomation);
  const allMilestones = useTodoStore((state) => state.allMilestones);
  const navigationOrder = useTodoStore((state) => state.navigationOrder);
  const hiddenNavigationItems = useTodoStore(
    (state) => state.hiddenNavigationItems,
  );
  const isHydrated = useTodoStore((state) => state.isHydrated);
  const persistenceReady = useTodoStore((state) => state.persistenceReady);
  const purgeExpiredTrash = useTodoStore((state) => state.purgeExpiredTrash);
  const trashRetentionDays = useTodoStore((state) => state.trashRetentionDays);
  const profile = useTodoStore((state) => state.profile);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!isHydrated || !persistenceReady) {
      return undefined;
    }

    const reconcile = () => {
      // 顺带清理垃圾桶中已超过保留期的任务与里程碑（幂等）。
      purgeExpiredTrash();
      reconcileMilestoneNotifications(
        useTodoStore.getState().allMilestones,
        useTodoStore.getState().language,
      ).catch((error: unknown) => {
        console.warn('Unable to schedule milestone reminders.', error);
      });
    };
    reconcile();
    const interval = setInterval(reconcile, 6 * 60 * 60 * 1000);
    const appStateSubscription = AppState.addEventListener(
      'change',
      (state) => {
        if (state === 'active') {
          reconcile();
        }
      },
    );
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        reconcile();
      }
    };
    if (Platform.OS === 'web') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    return () => {
      clearInterval(interval);
      appStateSubscription.remove();
      clearRuntimeMilestoneNotifications();
      if (Platform.OS === 'web') {
        document.removeEventListener(
          'visibilitychange',
          handleVisibilityChange,
        );
      }
    };
  }, [
    allMilestones,
    isHydrated,
    language,
    persistenceReady,
    purgeExpiredTrash,
    trashRetentionDays,
  ]);

  useEffect(() => {
    if (!isHydrated || !persistenceReady) {
      return undefined;
    }

    const timer = setTimeout(() => {
      if (!useTodoStore.getState().persistenceReady) return;
      const requestedState = persistedState(useTodoStore.getState());
      saveAppState(requestedState)
        .catch((error: unknown) => {
          console.warn('Unable to save LightFlux data.', error);
          useTodoStore.setState({ persistenceErrorAt: Date.now() });
        });
    }, 180);

    return () => clearTimeout(timer);
  }, [
    allTodos,
    allMilestones,
    projects,
    isHydrated,
    language,
    navigationOrder,
    hiddenNavigationItems,
    persistenceReady,
    taskEvents,
    localAutomation,
    trashRetentionDays,
    profile,
  ]);

  return children;
};
