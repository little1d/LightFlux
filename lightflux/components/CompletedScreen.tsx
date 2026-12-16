import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';

import { useCurrentDateKey } from '../hooks/useCurrentDateKey';
import {
  DESKTOP_LAYOUT_BREAKPOINT,
  readingListMaxWidth,
} from '../config/layout';
import { translations } from '../content';
import { buildChildCountByParent } from '../store/todoDomain';
import { useTodoStore } from '../store/todoStore';
import { Todo } from '../types/todo';
import { fromDateKey, toDateKey } from '../utils/date';
import { useToast } from './ui/ToastProvider';
import TaskIndicators from './tasks/TaskIndicators';
import {
  TaskCheckbox,
  TaskMoreButton,
  TaskNestingIndicator,
} from './tasks/TaskRowControls';
import {
  OpenTaskMenu,
  useTaskContextMenu,
} from './tasks/useTaskContextMenu';
import { color } from '../theme';
import Button from './ui/Button';
import PageHeader from './ui/PageHeader';

interface CompletedSection {
  data: Todo[];
  dateKey: string;
  latestTimestamp: number;
}

const completedTimestamp = (todo: Todo) =>
  todo.completedAt ?? todo.updatedAt;

const CompletedTaskRow = ({
  childCount,
  nested,
  onEdit,
  onOpenMenu,
  onToggle,
  selected,
  todo,
}: {
  childCount: number;
  nested: boolean;
  onEdit: (id: string) => void;
  onOpenMenu: OpenTaskMenu;
  onToggle: (id: string) => void;
  selected: boolean;
  todo: Todo;
}) => {
  const language = useTodoStore((state) => state.language);
  const labels = translations[language];
  const { targetRef, openFromButton, openFromLongPress } = useTaskContextMenu(
    todo.id,
    onOpenMenu,
  );

  return (
    <View
      className={`${nested ? 'ml-6 min-h-[44px]' : 'min-h-[52px]'} flex-row items-center border-b px-3`}
      ref={targetRef}
      style={
        selected
          ? { backgroundColor: color.accentSoft, borderColor: 'transparent' }
          : { backgroundColor: 'transparent', borderColor: color.borderSubtle }
      }
    >
      {nested ? <TaskNestingIndicator /> : null}
      <TaskCheckbox
        completed
        markActive={labels.markActive}
        markComplete={labels.markComplete}
        muted
        onPress={() => onToggle(todo.id)}
      />

      <Pressable
        accessibilityLabel={`${labels.editor.title}: ${todo.title}`}
        accessibilityRole="button"
        className="ml-3 flex-1 py-2.5"
        delayLongPress={350}
        onLongPress={openFromLongPress}
        onPress={() => onEdit(todo.id)}
      >
        {/* Secondary, not tertiary: a finished task is still something you
            read back, so it stays above 7:1 rather than fading into the rule
            lines. The muted check carries the "done" signal. */}
        <Text
          className="text-[14px] leading-[20px]"
          style={{ color: color.textSecondary }}
          numberOfLines={1}
        >
          {todo.title}
        </Text>
      </Pressable>

      <TaskIndicators childCount={childCount} todo={todo} />
      <TaskMoreButton
        label={labels.taskMenu.moreActions}
        onPress={openFromButton}
      />
    </View>
  );
};

const CompletedScreen = ({
  onEditTask,
  onOpenTaskMenu,
  selectedTaskId,
}: {
  onEditTask: (id: string) => void;
  onOpenTaskMenu: OpenTaskMenu;
  selectedTaskId: string | null;
}) => {
  const { language, todos, toggleTodo, trashTodos } = useTodoStore(
    useShallow((state) => ({
      language: state.language,
      todos: state.todos,
      toggleTodo: state.toggleTodo,
      trashTodos: state.trashTodos,
    })),
  );
  const labels = translations[language];
  const notify = useToast();
  const completedTodos = useMemo(
    () =>
      todos
        .filter((todo) => todo.completed)
        .sort((a, b) => completedTimestamp(b) - completedTimestamp(a)),
    [todos],
  );
  const completedIds = useMemo(
    () => new Set(completedTodos.map((todo) => todo.id)),
    [completedTodos],
  );
  const childCountByParent = useMemo(
    () => buildChildCountByParent(completedTodos),
    [completedTodos],
  );
  const sections = useMemo<CompletedSection[]>(() => {
    const grouped = new Map<string, Todo[]>();

    completedTodos.forEach((todo) => {
      const dateKey = toDateKey(new Date(completedTimestamp(todo)));
      const current = grouped.get(dateKey) ?? [];
      current.push(todo);
      grouped.set(dateKey, current);
    });

    return Array.from(grouped, ([dateKey, data]) => ({
      data,
      dateKey,
      latestTimestamp: Math.max(...data.map(completedTimestamp)),
    })).sort((a, b) => b.latestTimestamp - a.latestTimestamp);
  }, [completedTodos]);

  const today = useCurrentDateKey();
  const todayDate = fromDateKey(today);
  const { width } = useWindowDimensions();
  const [paneWidth, setPaneWidth] = useState(width);
  const compact = width < DESKTOP_LAYOUT_BREAKPOINT;
  const yesterdayDate = new Date(todayDate);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = toDateKey(yesterdayDate);

  const dateLabel = (dateKey: string) => {
    if (dateKey === today) {
      return labels.completed.today;
    }
    if (dateKey === yesterday) {
      return labels.completed.yesterday;
    }

    const [year, month, day] = dateKey.split('-').map(Number);
    return new Date(year, month - 1, day).toLocaleDateString(
      language === 'zh' ? 'zh-CN' : 'en-US',
      {
        day: 'numeric',
        month: 'long',
        weekday: 'short',
        year: year === todayDate.getFullYear() ? undefined : 'numeric',
      },
    );
  };

  const handleTrashAll = () => {
    const ids = completedTodos.map((todo) => todo.id);
    if (ids.length === 0) {
      return;
    }
    trashTodos(ids);
    notify(labels.notifications.completedTrashed(ids.length), 'success');
  };

  return (
    <View
      onLayout={(event) => setPaneWidth(event.nativeEvent.layout.width)}
      style={styles.screen}
    >
      <ExpoStatusBar style="dark" />
      <SafeAreaView style={styles.safeArea}>
        <SectionList
          contentContainerStyle={[
            styles.content,
            compact && styles.contentCompact,
          ]}
          keyExtractor={(todo) => todo.id}
          ListEmptyComponent={
            <View className="min-h-[380px] items-center justify-center px-8">
              <View className="mb-4 h-14 w-14 items-center justify-center rounded-[20px]" style={{ backgroundColor: color.accentSoft }}>
                <Text className="text-[24px] font-semibold" style={{ color: color.accentText }}>✓</Text>
              </View>
              <Text className="text-[17px] font-semibold" style={{ color: color.textPrimary }}>
                {labels.completed.emptyTitle}
              </Text>
              <Text className="mt-2 max-w-[320px] text-center text-[13px] leading-5" style={{ color: color.textTertiary }}>
                {labels.completed.emptyDescription}
              </Text>
            </View>
          }
          ListHeaderComponent={
            <PageHeader
              actions={
                completedTodos.length > 0 ? (
                  <Button
                    label={`${labels.completed.trashAll} · ${completedTodos.length}`}
                    onPress={handleTrashAll}
                    variant="secondary"
                  />
                ) : null
              }
              compact={compact}
              style={{
                paddingBottom: 20,
                paddingTop: compact ? 4 : 16,
              }}
              title={labels.completed.title}
            />
          }
          renderItem={({ item }) => (
            <CompletedTaskRow
              childCount={childCountByParent.get(item.id) ?? 0}
              nested={Boolean(
                item.parentId && completedIds.has(item.parentId),
              )}
              onEdit={onEditTask}
              onOpenMenu={onOpenTaskMenu}
              onToggle={toggleTodo}
              selected={selectedTaskId === item.id}
              todo={item}
            />
          )}
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {dateLabel(section.dateKey)}
              </Text>
              <Text style={styles.sectionCount}>
                {labels.completed.count(section.data.length)}
              </Text>
            </View>
          )}
          sections={sections}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          style={[styles.list, { maxWidth: readingListMaxWidth(paneWidth) }]}
        />
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    backgroundColor: 'transparent',
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  list: {
    alignSelf: 'center',
    width: '100%',
  },
  content: {
    flexGrow: 1,
    paddingBottom: 32,
    paddingHorizontal: 24,
  },
  contentCompact: {
    paddingHorizontal: 16,
    paddingTop: 70,
  },
  // A date reads as a heading over its group: larger, primary, with breathing
  // room above so groups separate without boxes around them.
  sectionHeader: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 6,
    paddingHorizontal: 4,
    paddingTop: 22,
  },
  sectionTitle: {
    color: color.textPrimary,
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 21,
  },
  sectionCount: {
    color: color.textTertiary,
    fontSize: 12,
    fontWeight: '500',
  },
});

export default CompletedScreen;
