import React, { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import {
  clearRuntimeReminders,
  reconcileMilestoneNotifications,
  reconcileTaskNotifications,
} from '../services/reminderNotifications';
import {
  useTaskReminderLeadMinutes,
  useTaskRemindersEnabled,
} from '../services/reminderSettings';
import {
  createAppStateBackup,
  parseAppStateBackup,
  saveAppState,
  saveLocalAppState,
} from '../services/todoStorage';
import { persistedState, persistedStoreSlice } from './todoStorePersistence';
import { useTodoStore } from './todoStore';

/**
 * Everything that drives the store from outside: flushing to disk, backups,
 * and the provider that hydrates on mount and saves after changes settle.
 */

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
  const taskRemindersEnabled = useTaskRemindersEnabled();
  const reminderLead = useTaskReminderLeadMinutes();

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
      clearRuntimeReminders();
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

  // Due reminders depend on the clock, not only on data: a task enters its
  // lead window while the app is open. The short delay keeps typing from
  // rescheduling the whole list on every edit; the interval keeps reminders
  // fresh without waiting for the next change.
  useEffect(() => {
    if (!isHydrated || !persistenceReady) {
      return undefined;
    }
    const reconcileTasks = () => {
      const state = useTodoStore.getState();
      reconcileTaskNotifications(state.allTodos, state.language).catch(
        (error: unknown) => {
          console.warn('Unable to schedule task reminders.', error);
        },
      );
    };
    const timer = setTimeout(reconcileTasks, 1500);
    const interval = setInterval(reconcileTasks, 5 * 60 * 1000);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [
    allTodos,
    isHydrated,
    language,
    persistenceReady,
    reminderLead,
    taskRemindersEnabled,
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
