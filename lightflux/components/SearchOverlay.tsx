import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';

import { inputAccentProps } from '../config/input';
import { DESKTOP_LAYOUT_BREAKPOINT } from '../config/layout';
import { translations } from '../content';
import { buildChildCountByParent } from '../store/todoDomain';
import { useTodoStore } from '../store/todoStore';
import { Todo } from '../types/todo';
import { fromDateKey } from '../utils/date';
import { richTextPreview } from '../utils/richText';
import TaskIndicators from './tasks/TaskIndicators';
import {
  TaskCheckbox,
  TaskNestingIndicator,
} from './tasks/TaskRowControls';
import IconButton from './ui/IconButton';
import { color, shadow } from '../theme';

const HighlightedText = ({
  query,
  text,
}: {
  query: string;
  text: string;
}) => {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  if (!normalizedQuery) {
    return <>{text}</>;
  }

  const parts: React.ReactNode[] = [];
  const normalizedText = text.toLocaleLowerCase();
  let offset = 0;
  let matchIndex = normalizedText.indexOf(normalizedQuery);

  while (matchIndex >= 0) {
    if (matchIndex > offset) {
      parts.push(text.slice(offset, matchIndex));
    }
    parts.push(
      <Text
        key={`${matchIndex}-${text.slice(matchIndex, matchIndex + normalizedQuery.length)}`}
        style={styles.highlight}
      >
        {text.slice(matchIndex, matchIndex + normalizedQuery.length)}
      </Text>,
    );
    offset = matchIndex + normalizedQuery.length;
    matchIndex = normalizedText.indexOf(normalizedQuery, offset);
  }

  if (offset < text.length) {
    parts.push(text.slice(offset));
  }
  return <>{parts}</>;
};

interface SearchResultRowProps {
  childCount: number;
  projectName?: string;
  onOpen: (id: string) => void;
  onToggle: (id: string) => void;
  query: string;
  selected: boolean;
  todo: Todo;
}

const SearchResultRow = ({
  childCount,
  projectName,
  onOpen,
  onToggle,
  query,
  selected,
  todo,
}: SearchResultRowProps) => {
  const language = useTodoStore((state) => state.language);
  const labels = translations[language];
  const preview = richTextPreview(todo.content, 140);

  return (
    <View
      style={[
        styles.resultRow,
        todo.parentId && styles.childResultRow,
        selected && styles.resultRowSelected,
      ]}
    >
      {todo.parentId ? <TaskNestingIndicator /> : null}
      <TaskCheckbox
        completed={todo.completed}
        markActive={labels.markActive}
        markComplete={labels.markComplete}
        onPress={() => onToggle(todo.id)}
        uncheckedBorderColor={color.borderStrong}
      />
      <Pressable
        accessibilityLabel={`${labels.editor.title}: ${todo.title}`}
        accessibilityRole="button"
        onPress={() => onOpen(todo.id)}
        style={({ pressed }) => [
          styles.resultContent,
          pressed && styles.resultPressed,
        ]}
      >
        <View style={styles.resultTitleRow}>
          <Text
            numberOfLines={1}
            style={[
              styles.resultTitle,
              todo.completed && styles.resultTitleCompleted,
            ]}
          >
            <HighlightedText query={query} text={todo.title} />
          </Text>
          {projectName ? (
            <Text numberOfLines={1} style={styles.projectName}>
              {projectName}
            </Text>
          ) : null}
        </View>
        {preview ? (
          <Text numberOfLines={1} style={styles.preview}>
            <HighlightedText query={query} text={preview} />
          </Text>
        ) : null}
        <Text style={styles.date}>
          {fromDateKey(todo.scheduledDate).toLocaleDateString(
            language === 'zh' ? 'zh-CN' : 'en-US',
            { month: 'short', day: 'numeric' },
          )}
        </Text>
      </Pressable>
      <TaskIndicators childCount={childCount} todo={todo} />
    </View>
  );
};

interface SearchOverlayProps {
  onClose: () => void;
  onOpenTask: (id: string) => void;
  selectedTaskId: string | null;
  visible: boolean;
}

const SearchOverlay = ({
  onClose,
  onOpenTask,
  selectedTaskId,
  visible,
}: SearchOverlayProps) => {
  const { language, todos, projects, toggleTodo } = useTodoStore(
    useShallow((state) => ({
      language: state.language,
      todos: state.todos,
      projects: state.projects,
      toggleTodo: state.toggleTodo,
    })),
  );
  const labels = translations[language];
  const inputRef = useRef<TextInput>(null);
  const progress = useRef(new Animated.Value(0)).current;
  const [query, setQuery] = useState('');
  const { width } = useWindowDimensions();
  const compact = width < DESKTOP_LAYOUT_BREAKPOINT;
  const nativeWorkspace = Platform.OS !== 'web';
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const projectNames = useMemo(
    () => new Map(projects.map((project) => [project.id, project.name])),
    [projects],
  );
  const childCountByParent = useMemo(
    () => buildChildCountByParent(todos),
    [todos],
  );
  // Building the haystack walks each task's whole rich-text document, so it must
  // not run per keystroke. It only depends on the tasks and project names, so
  // precompute it once and let the query scan the prepared strings.
  const searchTextByTaskId = useMemo(() => {
    const map = new Map<string, string>();
    todos.forEach((todo) => {
      map.set(
        todo.id,
        [
          todo.title,
          richTextPreview(todo.content, Number.MAX_SAFE_INTEGER),
          projectNames.get(todo.projectId ?? '') ?? '',
        ]
          .join(' ')
          .toLocaleLowerCase(),
      );
    });
    return map;
  }, [projectNames, todos]);
  const results = useMemo(() => {
    if (!normalizedQuery) {
      return [];
    }
    return todos.filter((todo) =>
      (searchTextByTaskId.get(todo.id) ?? '').includes(normalizedQuery),
    );
  }, [normalizedQuery, searchTextByTaskId, todos]);

  useEffect(() => {
    if (!visible) {
      return undefined;
    }
    setQuery('');
    progress.setValue(0);
    Animated.timing(progress, {
      duration: 140,
      easing: Easing.out(Easing.cubic),
      toValue: 1,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 40);
    return () => clearTimeout(focusTimer);
  }, [progress, visible]);

  if (!visible) {
    return null;
  }

  const openTask = (id: string) => {
    onOpenTask(id);
    onClose();
  };

  return (
    <Modal
      animationType="none"
      onRequestClose={onClose}
      transparent
      visible
    >
      <View style={styles.overlay}>
        {!nativeWorkspace ? (
          <Pressable
            accessibilityLabel={labels.search.close}
            onPress={onClose}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <SafeAreaView
          edges={nativeWorkspace ? ['top', 'bottom'] : []}
          style={
            nativeWorkspace
              ? styles.nativePosition
              : compact
                ? styles.compactPosition
                : styles.desktopPosition
          }
        >
          <Animated.View
            accessibilityLabel={labels.search.title}
            accessibilityViewIsModal
            style={[
              styles.panel,
              nativeWorkspace
                ? styles.nativePanel
                : compact
                  ? styles.compactPanel
                  : styles.desktopPanel,
              {
                opacity: progress,
                transform: [
                  {
                    translateY: progress.interpolate({
                      inputRange: [0, 1],
                    outputRange: [nativeWorkspace ? 8 : compact ? 18 : -8, 0],
                    }),
                  },
                  {
                    scale: progress.interpolate({
                      inputRange: [0, 1],
                    outputRange: [nativeWorkspace ? 1 : 0.985, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={styles.searchBar}>
              <Ionicons color={color.textTertiary} name="search-outline" size={24} />
              <TextInput
                {...inputAccentProps}
                accessibilityLabel={labels.search.placeholder}
                autoFocus
                onChangeText={setQuery}
                onSubmitEditing={() => {
                  if (results[0]) {
                    openTask(results[0].id);
                  }
                }}
                placeholder={labels.search.placeholder}
                placeholderTextColor={color.textTertiary}
                ref={inputRef}
                returnKeyType="search"
                style={styles.input}
                value={query}
              />
              {query ? (
                <IconButton
                  icon="close-circle"
                  label={labels.search.clear}
                  onPress={() => setQuery('')}
                  size="small"
                  tooltipPosition="bottom"
                  variant="transparent"
                />
              ) : null}
              <View style={styles.closeButtonDivider}>
                <IconButton
                  icon="close"
                  label={labels.search.close}
                  onPress={onClose}
                  size="small"
                  tooltipPosition="bottom"
                  variant="transparent"
                />
              </View>
            </View>

            {normalizedQuery ? (
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{labels.search.tasks}</Text>
                <Text style={styles.resultCount}>{results.length}</Text>
              </View>
            ) : null}

            <FlatList
              contentContainerStyle={[
                styles.listContent,
                results.length === 0 && styles.emptyListContent,
              ]}
              data={results}
              keyboardShouldPersistTaps="handled"
              keyExtractor={(todo) => todo.id}
              ListEmptyComponent={
                <View style={styles.empty}>
                  <View style={styles.emptyIcon}>
                    <Ionicons
                      color={color.accentText}
                      name="search-outline"
                      size={25}
                    />
                  </View>
                  <Text style={styles.emptyTitle}>
                    {normalizedQuery
                      ? labels.search.emptyTitle
                      : labels.search.idleTitle}
                  </Text>
                  <Text style={styles.emptyDescription}>
                    {normalizedQuery
                      ? labels.search.emptyDescription
                      : labels.search.idleDescription}
                  </Text>
                </View>
              }
              renderItem={({ item }) => (
                <SearchResultRow
                  childCount={childCountByParent.get(item.id) ?? 0}
                  projectName={projectNames.get(item.projectId ?? '')}
                  onOpen={openTask}
                  onToggle={toggleTodo}
                  query={query}
                  selected={selectedTaskId === item.id}
                  todo={item}
                />
              )}
              showsVerticalScrollIndicator={false}
              style={styles.list}
            />
            {!compact ? (
              <View style={styles.footer}>
                <Text style={styles.footerText}>{labels.search.shortcut}</Text>
              </View>
            ) : null}
          </Animated.View>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: color.textQuaternary,
    flex: 1,
  },
  desktopPosition: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'flex-start',
    paddingHorizontal: 24,
    paddingTop: 96,
    pointerEvents: 'box-none',
    zIndex: 1,
  },
  compactPosition: {
    flex: 1,
    justifyContent: 'flex-end',
    pointerEvents: 'box-none',
    zIndex: 1,
  },
  nativePosition: {
    backgroundColor: color.surfaceSunken,
    flex: 1,
    zIndex: 1,
  },
  panel: {
    backgroundColor: color.surfaceSolid,
    borderColor: color.borderDefault,
    borderWidth: 1,
    overflow: 'hidden',
    ...shadow.float,
  },
  desktopPanel: {
    borderRadius: 20,
    maxHeight: '72%',
    maxWidth: 760,
    minHeight: 320,
    width: '100%',
  },
  compactPanel: {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '88%',
    minHeight: 420,
    width: '100%',
  },
  nativePanel: {
    borderColor: 'transparent',
    borderRadius: 0,
    flex: 1,
    maxHeight: undefined,
    minHeight: undefined,
    shadowOpacity: 0,
    width: '100%',
  },
  searchBar: {
    alignItems: 'center',
    borderBottomColor: color.accentBorder,
    borderBottomWidth: 2,
    flexDirection: 'row',
    marginHorizontal: 22,
    minHeight: 70,
  },
  input: {
    color: color.textPrimary,
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 12,
    minHeight: 56,
    paddingVertical: 14,
  },
  closeButtonDivider: {
    borderLeftColor: color.borderDefault,
    borderLeftWidth: 1,
    marginLeft: 5,
    paddingLeft: 5,
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingBottom: 8,
    paddingHorizontal: 24,
    paddingTop: 18,
  },
  sectionTitle: {
    color: color.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  resultCount: {
    color: color.textTertiary,
    fontSize: 11,
    marginLeft: 7,
  },
  list: {
    flexShrink: 1,
  },
  listContent: {
    paddingBottom: 8,
    paddingHorizontal: 14,
  },
  emptyListContent: {
    flexGrow: 1,
  },
  empty: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    minHeight: 230,
    padding: 28,
  },
  emptyIcon: {
    alignItems: 'center',
    backgroundColor: color.accentSoftHover,
    borderRadius: 18,
    height: 52,
    justifyContent: 'center',
    marginBottom: 13,
    width: 52,
  },
  emptyTitle: {
    color: color.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  emptyDescription: {
    color: color.textTertiary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 7,
    maxWidth: 360,
    textAlign: 'center',
  },
  resultRow: {
    alignItems: 'center',
    borderBottomColor: color.borderDefault,
    borderBottomWidth: 1,
    borderRadius: 10,
    flexDirection: 'row',
    minHeight: 68,
    paddingHorizontal: 10,
  },
  childResultRow: {
    marginLeft: 20,
  },
  resultRowSelected: {
    backgroundColor: color.accentSoft,
    borderBottomColor: color.accentBorder,
  },
  resultContent: {
    flex: 1,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  resultPressed: {
    opacity: 0.68,
  },
  resultTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  resultTitle: {
    color: color.textPrimary,
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  resultTitleCompleted: {
    color: color.textTertiary,
    textDecorationLine: 'line-through',
  },
  projectName: {
    color: color.textTertiary,
    fontSize: 10,
    marginLeft: 12,
    maxWidth: 120,
  },
  preview: {
    color: color.textSecondary,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 2,
  },
  date: {
    color: color.textQuaternary,
    fontSize: 9,
    marginTop: 2,
  },
  highlight: {
    backgroundColor: color.warningSoft,
    color: color.textPrimary,
  },
  footer: {
    alignItems: 'center',
    borderTopColor: color.borderSubtle,
    borderTopWidth: 1,
    minHeight: 38,
    paddingHorizontal: 18,
  },
  footerText: {
    color: color.textTertiary,
    fontSize: 10,
    paddingVertical: 11,
  },
});

export default SearchOverlay;
