import { usePathname, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, useWindowDimensions } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import {
  COMPACT_MOBILE_HEIGHT_BREAKPOINT,
  DESKTOP_LAYOUT_BREAKPOINT,
} from '../../../config/layout';
import {
  NAV_ICONS,
  viewFromPathname,
} from '../../navigation/navigationConfig';
import type { NavigationDragState } from '../../navigation/navigationDrag';
import type {
  OpenTaskMenu,
  TaskMenuPosition,
} from '../../tasks/useTaskContextMenu';
import { useToast } from '../../ui/ToastProvider';
import type { AppShellValue, AppView } from '../../appShellContext';
import { useCurrentDateKey } from '../../../hooks/useCurrentDateKey';
import useDesktopRuntimeEffects from '../../../hooks/useDesktopRuntimeEffects';
import useWebKeyboardShortcuts from '../../../hooks/useWebKeyboardShortcuts';
import { useDesktopStore } from '../../../store/desktopStore';
import { flushChatState } from '../../../store/chatStore';
import { flushAppState } from '../../../store/todoLifecycle';
import { useTodoStore } from '../../../store/todoStore';
import { searchResultView } from '../../../store/todoDomain';
import { translations } from '../../../content';
import type {
  NavigationItemId,
  OptionalNavigationItemId,
} from '../../../types/todo';
import {
  DESKTOP_NAV_WIDTH,
  DIVIDER_WIDTH,
  MIN_DETAILS_WIDTH,
  MIN_LIST_WIDTH,
  type SelectedTask,
} from './appShellLayout';

export type AppShellModel = ReturnType<typeof useAppShellController>;

/**
 * Everything the shell needs before it can draw: selection, overlays, pane
 * sizes, navigation and the desktop/runtime side effects. Split out of the
 * root layout so `AppShellView` stays a description of the tree.
 */
export const useAppShellController = () => {
  const notify = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const activeView = viewFromPathname(pathname);
  const [selectedTask, setSelectedTask] = useState<SelectedTask | null>(null);
  const [listPaneWidth, setListPaneWidth] = useState<number | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickCreateRequestId, setQuickCreateRequestId] = useState(0);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddInitialDate, setQuickAddInitialDate] = useState<string | null>(
    null,
  );
  const [quickAddInitialTime, setQuickAddInitialTime] = useState<string | null>(
    null,
  );
  const [quickAddInitialEndTime, setQuickAddInitialEndTime] = useState<
    string | null
  >(null);
  const [updateMenuOpen, setUpdateMenuOpen] = useState(false);
  const [settingsPanelOpen, setSettingsPanelOpen] = useState(false);
  const { height, width } = useWindowDimensions();
  const settingsSlideAnim = useRef(new Animated.Value(-width)).current;
  const [navigationDrag, setNavigationDrag] =
    useState<NavigationDragState | null>(null);
  const notifiedUpdateVersion = useRef<string | null>(null);
  const [taskMenu, setTaskMenu] = useState<{
    todoId: string;
    position?: TaskMenuPosition;
  } | null>(null);
  const {
    clearPersistenceError,
    language,
    hiddenNavigationItems,
    navigationOrder,
    persistenceErrorAt,
    reorderNavigationItem,
    setNavigationItemVisible,
  } = useTodoStore(
    useShallow((state) => ({
      clearPersistenceError: state.clearPersistenceError,
      language: state.language,
      hiddenNavigationItems: state.hiddenNavigationItems,
      navigationOrder: state.navigationOrder,
      persistenceErrorAt: state.persistenceErrorAt,
      reorderNavigationItem: state.reorderNavigationItem,
      setNavigationItemVisible: state.setNavigationItemVisible,
    })),
  );
  const {
    checkForUpdates,
    desktopEnvironment,
    desktopPreferences,
    initializeDesktop,
    relaunchForUpdate,
    syncDesktopStatus,
    updateInfo,
    updateStatus,
  } = useDesktopStore(
    useShallow((state) => ({
      checkForUpdates: state.checkForUpdates,
      desktopEnvironment: state.environment,
      desktopPreferences: state.preferences,
      initializeDesktop: state.initialize,
      relaunchForUpdate: state.relaunchForUpdate,
      syncDesktopStatus: state.syncStatus,
      updateInfo: state.updateInfo,
      updateStatus: state.updateStatus,
    })),
  );
  const currentDateKey = useCurrentDateKey();
  const todayPendingCount = useTodoStore(
    (state) =>
      state.todos.filter(
        (todo) =>
          !todo.completed && todo.scheduledDate === currentDateKey,
      ).length,
  );
  const overdueCount = useTodoStore(
    (state) =>
      state.todos.filter(
        (todo) =>
          !todo.completed && todo.scheduledDate < currentDateKey,
      ).length,
  );
  const selectedTaskVisible = useTodoStore((state) => {
    if (!selectedTask) {
      return true;
    }
    if (selectedTask.readOnly) {
      return state.trashedTodos.some(
        (todo) => todo.id === selectedTask.id,
      );
    }

    const todo = state.todos.find((item) => item.id === selectedTask.id);
    if (!todo) {
      return false;
    }
    if (activeView === 'today' || activeView === 'projects') {
      return !todo.completed;
    }
    if (activeView === 'completed') {
      return todo.completed;
    }
    return true;
  });
  const labels = translations[language];
  const usesDesktopLayout = width >= DESKTOP_LAYOUT_BREAKPOINT;
  const compactMobileHeight =
    !usesDesktopLayout && height < COMPACT_MOBILE_HEIGHT_BREAKPOINT;
  // The highlight marks the task open in the details pane only. Letting an open
  // context menu take over `selectedTaskId` moved the highlight off the task
  // whose details were showing, so two rows could look selected in turn.
  const selectedTaskId = selectedTask?.id ?? null;
  const availableDesktopWidth = width - DESKTOP_NAV_WIDTH;
  const maximumListWidth = Math.max(
    MIN_LIST_WIDTH,
    availableDesktopWidth - MIN_DETAILS_WIDTH - DIVIDER_WIDTH,
  );
  const resolvedListPaneWidth = Math.min(
    maximumListWidth,
    Math.max(
      MIN_LIST_WIDTH,
      listPaneWidth ?? Math.round(availableDesktopWidth * 0.46),
    ),
  );
  const visibleNavigationOrder = navigationOrder.filter(
    (id) => !hiddenNavigationItems.includes(id as OptionalNavigationItemId) &&
      (id !== 'chat' || Platform.OS === 'web'),
  );
  const navigationItems = visibleNavigationOrder
    .map((id) => ({
      id,
      icon: NAV_ICONS[id],
    }));
  const moveNavigationItem = useCallback(
    (id: NavigationItemId, targetIndex: number) => {
      const sourceIndex = navigationOrder.indexOf(id);
      const targetId = visibleNavigationOrder[
        Math.max(0, Math.min(targetIndex, visibleNavigationOrder.length - 1))
      ];
      const targetOrderIndex = targetId
        ? navigationOrder.indexOf(targetId)
        : sourceIndex;
      if (sourceIndex < 0 || targetOrderIndex < 0) {
        return;
      }
      const boundedTarget = Math.max(
        0,
        Math.min(targetOrderIndex, navigationOrder.length - 1),
      );
      if (sourceIndex === boundedTarget) {
        return;
      }

      reorderNavigationItem(id, boundedTarget);
      notify(labels.notifications.orderUpdated);
    },
    [
      labels.notifications.orderUpdated,
      navigationOrder,
      notify,
      reorderNavigationItem,
      visibleNavigationOrder,
    ],
  );

  const openTaskMenu = useCallback<OpenTaskMenu>((todoId, position) => {
    setTaskMenu({ todoId, position });
  }, []);
  const openActiveTask = useCallback((id: string) => {
    setSelectedTask({
      id,
      readOnly: false,
      requestId: Date.now(),
    });
  }, []);
  // Navigate imperatively; on narrow layouts settings is a slide-over panel
  // rather than a route so the underlying task surface stays mounted behind it.
  const changeView = useCallback(
    (view: AppView) => {
      if (!usesDesktopLayout && view === 'settings') {
        setSettingsPanelOpen(true);
        return;
      }
      setSelectedTask(null);
      setTaskMenu(null);
      router.push(`/${view}`);
    },
    [router, usesDesktopLayout],
  );
  const openSearchTask = useCallback(
    (id: string) => {
      const todo = useTodoStore
        .getState()
        .todos.find((item) => item.id === id);
      if (!todo) {
        return;
      }
      setTaskMenu(null);
      router.push(`/${searchResultView(todo)}`);
      setSelectedTask({
        id,
        readOnly: false,
        requestId: Date.now(),
      });
    },
    [router],
  );
  const openTrashedTask = useCallback((id: string) => {
    setSelectedTask({
      id,
      readOnly: true,
      requestId: Date.now(),
    });
  }, []);
  const closeSelectedTask = useCallback(() => {
    setSelectedTask(null);
  }, []);
  const openCalendarAdd = useCallback(
    (dateKey: string, startTime?: string, endTime?: string) => {
      setQuickAddInitialDate(dateKey);
      setQuickAddInitialTime(startTime ?? null);
      setQuickAddInitialEndTime(endTime ?? null);
      setQuickAddOpen(true);
    },
    [],
  );
  useEffect(() => {
    Animated.timing(settingsSlideAnim, {
      toValue: settingsPanelOpen ? 0 : -width,
      duration: 260,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [settingsPanelOpen, settingsSlideAnim, width]);
  const openSearch = useCallback(() => {
    setTaskMenu(null);
    setSearchOpen(true);
  }, []);
  const selectNavigationView = useCallback(
    (view: NavigationItemId) => {
      setSearchOpen(false);
      changeView(view);
    },
    [changeView],
  );
  const setNavigationVisible = useCallback(
    (id: OptionalNavigationItemId, visible: boolean) => {
      setNavigationItemVisible(id, visible);
      if (!visible && activeView === id) {
        changeView('today');
      }
    },
    [activeView, changeView, setNavigationItemVisible],
  );
  const relaunchWithFlush = useCallback(async () => {
    try {
      await flushAppState();
      await flushChatState();
      await relaunchForUpdate();
    } catch {
      notify(labels.notifications.saveFailed, 'error');
    }
  }, [relaunchForUpdate, notify, labels.notifications.saveFailed]);
  const composeTask = useCallback(() => {
    setQuickCreateRequestId(Date.now());
  }, []);
  const resetOverlays = useCallback(() => {
    setSearchOpen(false);
    setTaskMenu(null);
    setSelectedTask(null);
  }, []);

  useDesktopRuntimeEffects({
    changeView,
    checkForUpdates,
    composeTask,
    initializeDesktop,
    isDesktop: desktopEnvironment.isDesktop,
    notify,
    onQuitFailed: labels.notifications.saveFailed,
    openUpdateMenu: () => setUpdateMenuOpen(true),
    updaterConfigured: desktopEnvironment.updaterConfigured,
    updateStatus,
  });

  useWebKeyboardShortcuts({
    onComposeTask: () => {
      changeView('today');
      composeTask();
    },
    onOpenSearch: openSearch,
    onOpenSettings: () => changeView('settings'),
    onReset: resetOverlays,
    onSwitchView: changeView,
  });

  useEffect(() => {
    if (!desktopEnvironment.isDesktop) {
      return;
    }
    const badgeCount =
      desktopPreferences.dockBadge === 'none'
        ? null
        : desktopPreferences.dockBadge === 'overdue'
          ? overdueCount
          : todayPendingCount;
    void syncDesktopStatus({
      badgeCount: badgeCount && badgeCount > 0 ? badgeCount : null,
      language,
      overdueCount,
      todayCount: todayPendingCount,
    });
  }, [
    desktopEnvironment.isDesktop,
    desktopPreferences.dockBadge,
    language,
    overdueCount,
    syncDesktopStatus,
    todayPendingCount,
    updateInfo?.version,
    updateStatus,
  ]);

  useEffect(() => {
    if (
      !updateInfo ||
      updateStatus !== 'available' ||
      desktopPreferences.updateReminder !== 'sidebar-and-toast' ||
      notifiedUpdateVersion.current === updateInfo.version
    ) {
      return;
    }
    notifiedUpdateVersion.current = updateInfo.version;
    notify(labels.desktop.newVersionAvailable(updateInfo.version));
  }, [
    desktopPreferences.updateReminder,
    labels.desktop,
    notify,
    updateInfo,
    updateStatus,
  ]);

  useEffect(() => {
    if (updateInfo?.required) {
      setUpdateMenuOpen(true);
    }
  }, [updateInfo]);

  useEffect(() => {
    if (!selectedTask) {
      return;
    }

    if (!selectedTaskVisible) {
      setSelectedTask(null);
    }
  }, [selectedTask, selectedTaskVisible]);

  useEffect(() => {
    if (persistenceErrorAt) {
      notify(labels.notifications.saveFailed, 'error');
      clearPersistenceError();
    }
  }, [
    clearPersistenceError,
    labels.notifications.saveFailed,
    notify,
    persistenceErrorAt,
  ]);

  const shellValue = useMemo<AppShellValue>(
    () => ({
      selectedTaskId,
      quickCreateRequestId,
      openTaskMenu,
      openActiveTask,
      closeActiveTask: closeSelectedTask,
      openTrashedTask,
      openCalendarAdd,
      notify,
      changeView,
      hiddenNavigationItems,
      setNavigationVisible,
    }),
    [
      changeView,
      closeSelectedTask,
      hiddenNavigationItems,
      notify,
      openActiveTask,
      openCalendarAdd,
      openTaskMenu,
      openTrashedTask,
      quickCreateRequestId,
      selectedTaskId,
      setNavigationVisible,
    ],
  );

  const showSidebarUpdate =
    Boolean(updateInfo) &&
    desktopPreferences.updateReminder !== 'settings-only' &&
    updateStatus !== 'idle' &&
    updateStatus !== 'unavailable';
  const mobileEditorOpen = Boolean(selectedTask && !usesDesktopLayout);
  const mainContentHidden = mobileEditorOpen || searchOpen;
  const showMobileUtilities =
    !usesDesktopLayout &&
    activeView !== 'chat' &&
    !selectedTask &&
    !settingsPanelOpen &&
    navigationItems.some((item) => item.id === activeView);
  const showAppShell = useTodoStore((state) => state.isHydrated);
  const persistenceReady = useTodoStore((state) => state.persistenceReady);

  return {
    activeView,
    changeView,
    closeSelectedTask,
    compactMobileHeight,
    height,
    hiddenNavigationItems,
    labels,
    language,
    mainContentHidden,
    maximumListWidth,
    moveNavigationItem,
    navigationDrag,
    navigationItems,
    openSearch,
    openSearchTask,
    openTrashedTask,
    pathname,
    persistenceReady,
    quickAddInitialDate,
    quickAddInitialEndTime,
    quickAddInitialTime,
    quickAddOpen,
    relaunchWithFlush,
    resolvedListPaneWidth,
    searchOpen,
    selectedTask,
    selectedTaskId,
    selectNavigationView,
    setListPaneWidth,
    setNavigationDrag,
    setNavigationVisible,
    setQuickAddInitialDate,
    setQuickAddInitialEndTime,
    setQuickAddInitialTime,
    setQuickAddOpen,
    setSearchOpen,
    setSelectedTask,
    setSettingsPanelOpen,
    setTaskMenu,
    setUpdateMenuOpen,
    settingsPanelOpen,
    settingsSlideAnim,
    shellValue,
    showAppShell,
    showMobileUtilities,
    showSidebarUpdate,
    taskMenu,
    updateInfo,
    updateMenuOpen,
    updateStatus,
    usesDesktopLayout,
    width,
  };
};
