import {
  INBOX_PROJECT_ID,
  Language,
  PersistedAppState,
  Project,
} from '../types/todo';
import { DEFAULT_PROJECT_COLOR } from '../theme/palette';
import { milestoneState } from './milestoneDomain';
import { todoState } from './todoDomain';
import type { TodoStore } from './todoStore';

/**
 * Pure mapping between the in-memory store and the persisted file.
 *
 * Nothing here touches the store instance, so it can be imported by the store,
 * the loopback bridge and the chat tools without a cycle at runtime.
 */

export const makeId = (): string =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const createInboxProject = (
  language: Language,
  timestamp = Date.now(),
): Project => ({
  id: INBOX_PROJECT_ID,
  name: language === 'en' ? 'Inbox' : '收件箱',
  color: DEFAULT_PROJECT_COLOR,
  createdAt: timestamp,
  kind: 'inbox',
  sortOrder: 0,
});

/** The persisted slice of a loaded file, shaped for `setState`. */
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

/** The file written to disk from the current store state. */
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
