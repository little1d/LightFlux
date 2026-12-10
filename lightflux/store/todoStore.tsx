import type React from 'react';
import { create } from 'zustand';

import { loadAppState } from '../services/todoStorage';
import {
  DEFAULT_HIDDEN_NAVIGATION_ITEM_IDS,
  DEFAULT_TRASH_RETENTION_DAYS,
  Language,
  Milestone,
  MilestoneUpdate,
  NAVIGATION_ITEM_IDS,
  NavigationItemId,
  NewMilestone,
  NewTodo,
  OptionalNavigationItemId,
  PersistedAppState,
  Profile,
  Project,
  ProjectPlacement,
  TaskEvent,
  Todo,
  TodoUpdate,
  TrashRetentionDays,
  defaultAvatarSeed,
} from '../types/todo';
import { createMilestoneActions } from './actions/milestoneActions';
import { createPreferenceActions } from './actions/preferenceActions';
import { createProjectActions } from './actions/projectActions';
import { createTaskActions } from './actions/taskActions';
import { milestoneState } from './milestoneDomain';
import { todoState } from './todoDomain';
import { createInboxProject, persistedStoreSlice } from './todoStorePersistence';

// Kept for the loopback bridge and the chat tools, which import from here.
export { persistedState, persistedStoreSlice } from './todoStorePersistence';

export interface TodoStore {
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
  /** Moves a task's branch to a project; `targetIndex` places it among siblings. */
  moveTodoToProject: (
    id: string,
    projectId: string,
    targetIndex?: number,
  ) => void;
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

let hydrationPromise: Promise<void> | null = null;

/**
 * The store holds the state and hydration; mutations live in `./actions`,
 * one module per area (tasks, projects, milestones, preferences), and the
 * lifecycle (flush, backup, provider) lives in `./todoLifecycle`.
 */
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

  ...createTaskActions(set, get),
  ...createProjectActions(set),
  ...createMilestoneActions(set),
  ...createPreferenceActions(set),
}));
