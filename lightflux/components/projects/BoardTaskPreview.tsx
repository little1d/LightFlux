import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type ViewStyle,
} from 'react-native';

import { translations } from '../../content';
import { byTodoOrder } from '../../store/todoDomain';
import { useTodoStore } from '../../store/todoStore';
import { color, glass, shadow } from '../../theme';
import type { Language, Todo } from '../../types/todo';
import { dueCardLabel } from '../../utils/dueStatus';
import { richTextPreview } from '../../utils/richText';
import {
  TASK_PRIORITY_THEME,
  TaskPriorityIcon,
} from '../tasks/TaskPriorityIndicator';
import Button from '../ui/Button';
import Portal from '../ui/Portal';
import { tint } from './colorTint';
import { dueColor } from './dueTone';

const PREVIEW_WIDTH = 336;

// React Native Web makes every View `position: relative`; fixed anchors the
// surface to the viewport so the card's scroll offsets do not shift it.
const webFixedPosition = { position: 'fixed' } as unknown as ViewStyle;

const timeRange = (todo: Todo): string => {
  if (!todo.scheduledTime) {
    return '';
  }
  return todo.scheduledEndTime
    ? `${todo.scheduledTime}–${todo.scheduledEndTime}`
    : todo.scheduledTime;
};

/**
 * A board card's details, previewed in place. The right-hand editor works for
 * a list, where opening a row keeps the surrounding rows visible; on a board it
 * shoves the columns aside and breaks the scan. This card shows enough to
 * decide — date, priority, notes, subtasks — and hands off to the full editor
 * only when someone asks for it.
 */
const BoardTaskPreview = ({
  anchor,
  language,
  onClose,
  onOpenDetails,
  onToggle,
  todoId,
  today,
}: {
  anchor?: { x: number; y: number };
  language: Language;
  onClose: () => void;
  onOpenDetails: (id: string) => void;
  onToggle: (id: string) => void;
  todoId: string;
  today: string;
}) => {
  const labels = translations[language];
  const viewport = useWindowDimensions();
  const allTodos = useTodoStore((state) => state.todos);
  const projects = useTodoStore((state) => state.projects);
  const todo = allTodos.find((item) => item.id === todoId) ?? null;
  const project = projects.find((item) => item.id === todo?.projectId) ?? null;
  const subtasks = useMemo(
    () =>
      allTodos
        .filter(
          (item) => item.parentId === todoId && item.trashedAt === null,
        )
        .sort(byTodoOrder),
    [allTodos, todoId],
  );
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, {
      duration: 110,
      easing: Easing.out(Easing.quad),
      toValue: 1,
      useNativeDriver: false,
    }).start();
  }, [opacity]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        // Claim the key so the shell does not also close the details pane.
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', closeOnEscape, true);
    return () =>
      document.removeEventListener('keydown', closeOnEscape, true);
  }, [onClose]);

  if (!todo) {
    return null;
  }

  const width = Math.min(PREVIEW_WIDTH, Math.max(0, viewport.width - 24));
  const estimatedHeight = 340;
  const place = (() => {
    if (!anchor) {
      return {
        left: Math.max(12, Math.round((viewport.width - width) / 2)),
        top: Math.max(12, Math.round((viewport.height - estimatedHeight) / 2)),
      };
    }
    const gap = 16;
    const fitsRight = anchor.x + gap + width <= viewport.width - 12;
    const left = fitsRight
      ? anchor.x + gap
      : Math.max(12, anchor.x - gap - width);
    return {
      left: Math.max(12, Math.min(left, viewport.width - width - 12)),
      top: Math.max(
        12,
        Math.min(anchor.y - 12, viewport.height - estimatedHeight - 12),
      ),
    };
  })();

  const due = dueCardLabel(todo.scheduledDate, today, language);
  const time = timeRange(todo);
  const notes = richTextPreview(todo.content, 180);
  const doneSubtasks = subtasks.filter((item) => item.completed).length;

  return (
    <Portal>
      <View
        {...({ style: [styles.overlay, webFixedPosition] } as object)}
      >
        <Pressable
          accessibilityLabel={labels.editor.close}
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View
          accessibilityLabel={todo.title}
          style={[
            styles.surface,
            {
              left: place.left,
              maxHeight: Math.max(240, viewport.height - 24),
              opacity,
              top: place.top,
              width,
            },
          ]}
          {...({ role: 'dialog' } as object)}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.header}>
              {project ? (
                <View
                  style={[
                    styles.projectPill,
                    { backgroundColor: tint(project.color, 0.16) },
                  ]}
                >
                  <View
                    style={[styles.dot, { backgroundColor: project.color }]}
                  />
                  <Text numberOfLines={1} style={styles.projectName}>
                    {project.name}
                  </Text>
                </View>
              ) : (
                <View />
              )}
              <Pressable
                accessibilityLabel={labels.editor.close}
                accessibilityRole="button"
                onPress={onClose}
                style={styles.closeButton}
              >
                <Ionicons
                  color={color.textTertiary}
                  name="close"
                  size={14}
                />
              </Pressable>
            </View>

            <Text
              selectable
              style={[
                styles.title,
                todo.completed && styles.titleDone,
              ]}
            >
              {todo.title}
            </Text>

            <View style={styles.meta}>
              <View style={styles.metaItem}>
                <Ionicons
                  color={dueColor(due.status)}
                  name={
                    due.status === 'overdue'
                      ? 'alert-circle'
                      : 'calendar-outline'
                  }
                  size={12}
                />
                <Text
                  style={[styles.metaText, { color: dueColor(due.status) }]}
                >
                  {due.text}
                  {time ? ` ${time}` : ''}
                </Text>
              </View>
              {todo.priority !== 'none' ? (
                <View style={styles.metaItem}>
                  <TaskPriorityIcon priority={todo.priority} size={12} />
                  <Text
                    style={[
                      styles.metaText,
                      {
                        color: TASK_PRIORITY_THEME[todo.priority].color,
                      },
                    ]}
                  >
                    {labels.taskMenu.priorityOptions[todo.priority]}
                  </Text>
                </View>
              ) : null}
              {subtasks.length > 0 ? (
                <View style={styles.metaItem}>
                  <Ionicons
                    color={color.textTertiary}
                    name="git-merge-outline"
                    size={12}
                  />
                  <Text style={styles.metaText}>
                    {labels.projects.subtaskProgress(
                      doneSubtasks,
                      subtasks.length,
                    )}
                  </Text>
                </View>
              ) : null}
            </View>

            {notes ? (
              <Text
                numberOfLines={4}
                selectable
                style={styles.notes}
              >
                {notes}
              </Text>
            ) : null}

            {subtasks.length > 0 ? (
              <View style={styles.subtasks}>
                {subtasks.slice(0, 3).map((subtask) => (
                  <View key={subtask.id} style={styles.subtaskRow}>
                    <Ionicons
                      color={
                        subtask.completed
                          ? color.successText
                          : color.borderStrong
                      }
                      name={
                        subtask.completed
                          ? 'checkmark-circle'
                          : 'ellipse-outline'
                      }
                      size={12}
                    />
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.subtaskTitle,
                        subtask.completed && styles.subtaskDone,
                      ]}
                    >
                      {subtask.title}
                    </Text>
                  </View>
                ))}
                {subtasks.length > 3 ? (
                  <Text style={styles.moreSubtasks}>
                    +{subtasks.length - 3}
                  </Text>
                ) : null}
              </View>
            ) : null}

            <View style={styles.actions}>
              <Button
                label={
                  todo.completed
                    ? labels.markActive
                    : labels.markComplete
                }
                onPress={() => {
                  onToggle(todo.id);
                  onClose();
                }}
                size="small"
                variant="ghost"
              />
              <Button
                label={labels.projects.openTask}
                onPress={() => {
                  onClose();
                  onOpenDetails(todo.id);
                }}
                size="small"
              />
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </Portal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 11000,
  },
  surface: {
    ...glass.float,
    borderColor: color.borderDefault,
    borderRadius: 16,
    borderWidth: 1,
    ...shadow.float,
    overflow: 'hidden',
    position: 'absolute',
  },
  content: {
    gap: 10,
    padding: 14,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  projectPill: {
    alignItems: 'center',
    borderRadius: 999,
    flexDirection: 'row',
    gap: 6,
    maxWidth: PREVIEW_WIDTH - 80,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  dot: {
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  projectName: {
    color: color.textSecondary,
    flexShrink: 1,
    fontSize: 11.5,
    fontWeight: '600',
  },
  closeButton: {
    alignItems: 'center',
    borderRadius: 7,
    height: 22,
    justifyContent: 'center',
    width: 22,
    ...({ cursor: 'pointer' } as object),
  },
  title: {
    color: color.textPrimary,
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 21,
  },
  titleDone: {
    color: color.textQuaternary,
    textDecorationLine: 'line-through',
  },
  meta: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metaItem: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  metaText: {
    color: color.textTertiary,
    fontSize: 11.5,
    fontWeight: '500',
  },
  notes: {
    backgroundColor: color.surfaceSunken,
    borderRadius: 10,
    color: color.textSecondary,
    fontSize: 12.5,
    lineHeight: 18,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  subtasks: {
    gap: 5,
  },
  subtaskRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  subtaskTitle: {
    color: color.textSecondary,
    flex: 1,
    fontSize: 12,
  },
  subtaskDone: {
    color: color.textQuaternary,
    textDecorationLine: 'line-through',
  },
  moreSubtasks: {
    color: color.textTertiary,
    fontSize: 11,
    marginLeft: 18,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'flex-end',
    marginTop: 2,
  },
});

export default BoardTaskPreview;
