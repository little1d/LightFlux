import { Slot } from 'expo-router';
import { Text, View } from 'react-native';

import SearchOverlay from '../../SearchOverlay';
import DesktopUpdateMenu from '../../desktop/DesktopUpdateMenu';
import TaskEditorScreen from '../../editor/TaskEditorScreen';
import MobileEditorOverlay from '../MobileEditorOverlay';
import MobileNavigationBar from '../MobileNavigationBar';
import MobileUtilityOverlay from '../MobileUtilityOverlay';
import DesktopSidebar from '../DesktopSidebar';
import ResizableDivider from '../ResizableDivider';
import SettingsPanelOverlay from '../SettingsPanelOverlay';
import styles from '../appShellStyles';
import TaskActionMenu from '../../tasks/TaskActionMenu';
import MobileQuickAddButton from '../../tasks/MobileQuickAddButton';
import QuickAddTaskSheet from '../../tasks/QuickAddTaskSheet';
import IconButton from '../../ui/IconButton';
import { AppShellProvider } from '../../appShellContext';
import TitlebarDragRegion from '../TitlebarDragRegion';
import { color, nativeGlass } from '../../../theme';
import { MIN_LIST_WIDTH } from './appShellLayout';
import type { AppShellModel } from './useAppShellController';

/**
 * The tree the shell draws. All state and behaviour come from the controller,
 * so this file stays a readable description of what is on screen.
 */
export const AppShellView = ({ model }: { model: AppShellModel }) => {
  const {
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
  } = model;

  return (
    <>
    <View
      accessibilityElementsHidden={mainContentHidden}
      aria-hidden={mainContentHidden || undefined}
      importantForAccessibility={
        mainContentHidden ? 'no-hide-descendants' : 'auto'
      }
      style={[
        styles.appShell,
        { width },
        !showAppShell && styles.appShellHidden,
      ]}
    >
      {showAppShell && usesDesktopLayout ? (
        <DesktopSidebar
          // Statistics has its own rail button now, so only Settings lights up
          // the account trigger.
          accountActive={activeView === 'settings'}
          accountLabel={labels.account.settings}
          activeView={activeView}
          items={navigationItems}
          labels={labels.navigation}
          navigationDrag={navigationDrag}
          onAccountPress={() => changeView('settings')}
          onDragStateChange={setNavigationDrag}
          onMove={moveNavigationItem}
          onOpenStatistics={() => changeView('statistics')}
          onSelect={selectNavigationView}
          onUpdatePress={() => setUpdateMenuOpen(true)}
          // Names under the icons when the window is tall enough for them.
          showLabels={height >= 620}
          showUpdate={showSidebarUpdate}
          statisticsActive={activeView === 'statistics'}
          statisticsLabel={labels.statistics.title}
          updateLabel={labels.desktop.updateToVersion(
            updateInfo?.version ?? '',
          )}
          updateReady={updateStatus === 'ready'}
        />
      ) : null}

      <View
        key="route-pane"
        style={
          [
            usesDesktopLayout && selectedTask
              ? { width: resolvedListPaneWidth }
              : styles.fullPane,
            styles.contentPane,
          ]
        }
      >
        <View style={styles.fullPane}>
          <AppShellProvider value={shellValue}>
            {showAppShell && !persistenceReady && activeView !== 'settings' ? (
              <View style={{ padding: 32, gap: 16 }}>
                <Text style={{ fontSize: 18, color: color.textPrimary }}>
                  {language === 'zh' ? '本地数据未能安全读取' : 'Local data could not be safely loaded'}
                </Text>
                <Text style={{ fontSize: 14, color: color.textSecondary }}>
                  {language === 'zh'
                    ? '原始文件已保留，写入已暂停。请在设置中恢复备份。'
                    : 'Original files are preserved and writes are paused. Restore a backup in Settings.'}
                </Text>
                <IconButton icon="settings-outline" label={labels.settings.title} onPress={() => changeView('settings')} />
              </View>
            ) : (
              // Keyed on the route so a view change replays the short fade in
              // webBaseStyles.ts (and does nothing under reduce motion).
              <View
                key={pathname}
                {...({ dataSet: { lfPage: '' } } as object)}
                style={styles.fullPane}
              >
                <Slot />
              </View>
            )}
          </AppShellProvider>
        </View>

        {showAppShell &&
        !usesDesktopLayout &&
        activeView !== 'statistics' ? (
          <MobileNavigationBar
            activeView={activeView}
            compact={compactMobileHeight}
            items={navigationItems}
            labels={labels.navigation}
            onSelect={selectNavigationView}
          />
        ) : null}
      </View>

      {showAppShell && usesDesktopLayout && selectedTask ? (
        <>
          <ResizableDivider
            label={labels.editor.resizePane}
            maxWidth={maximumListWidth}
            minWidth={MIN_LIST_WIDTH}
            onResize={setListPaneWidth}
            width={resolvedListPaneWidth}
          />
          <View style={styles.detailsPane}>
            <TaskEditorScreen
              embedded
              key={`${selectedTask.id}-${selectedTask.requestId}`}
              onClose={closeSelectedTask}
              readOnly={selectedTask.readOnly}
              todoId={selectedTask.id}
            />
          </View>
        </>
      ) : null}

      {showAppShell && usesDesktopLayout && nativeGlass ? (
        <TitlebarDragRegion />
      ) : null}

      {showAppShell && showMobileUtilities ? (
        <MobileUtilityOverlay
          accountActive={settingsPanelOpen}
          accountLabel={labels.account.settings}
          onAccountPress={() => setSettingsPanelOpen(true)}
          onSearchPress={openSearch}
          searchLabel={labels.search.title}
        />
      ) : null}

      {showAppShell && taskMenu ? (
        <TaskActionMenu
          onClose={() => setTaskMenu(null)}
          onTrash={(todoId) =>
            setSelectedTask((current) =>
              current?.id === todoId ? null : current,
            )
          }
          position={taskMenu.position}
          todoId={taskMenu.todoId}
        />
      ) : null}

      {showAppShell && updateMenuOpen && updateInfo ? (
        <DesktopUpdateMenu
          language={language}
          onClose={() => setUpdateMenuOpen(false)}
          onRelaunch={relaunchWithFlush}
          position={{ x: 90, y: Math.max(12, height - 290) }}
        />
      ) : null}
      {showAppShell &&
      !usesDesktopLayout &&
      !selectedTask &&
      !settingsPanelOpen &&
      !quickAddOpen &&
      (activeView === 'today' || activeView === 'projects') ? (
        <MobileQuickAddButton
          label={labels.addTask}
          onPress={() => {
            setQuickAddInitialDate(null);
            setQuickAddOpen(true);
          }}
        />
      ) : null}
    </View>
    {showAppShell && settingsPanelOpen && !usesDesktopLayout ? (
      <SettingsPanelOverlay
        hiddenNavigationItems={hiddenNavigationItems}
        onClose={() => setSettingsPanelOpen(false)}
        onNavigationVisibilityChange={setNavigationVisible}
        onOpenStatistics={() => {
          setSettingsPanelOpen(false);
          changeView('statistics');
        }}
        slideAnim={settingsSlideAnim}
        width={width}
      />
    ) : null}
    {showAppShell ? (
      <>
        <SearchOverlay
          onClose={() => setSearchOpen(false)}
          onOpenTask={openSearchTask}
          selectedTaskId={selectedTaskId}
          visible={searchOpen}
        />
        <QuickAddTaskSheet
          initialDate={quickAddInitialDate ?? undefined}
          initialEndTime={quickAddInitialEndTime ?? undefined}
          initialTime={quickAddInitialTime ?? undefined}
          onClose={() => {
            setQuickAddOpen(false);
            setQuickAddInitialDate(null);
            setQuickAddInitialTime(null);
            setQuickAddInitialEndTime(null);
          }}
          visible={quickAddOpen}
        />
      </>
    ) : null}
    {showAppShell && selectedTask && !usesDesktopLayout ? (
      <MobileEditorOverlay
        closeLabel={labels.editor.close}
        height={height}
        onClose={closeSelectedTask}
        readOnly={selectedTask.readOnly}
        requestKey={`${selectedTask.id}-${selectedTask.requestId}`}
        todoId={selectedTask.id}
      />
    ) : null}
    </>
  );
};
