import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import type { Translation } from '../../content/types';
import { color, shadow } from '../../theme';
import type { Language, Todo } from '../../types/todo';
import { dueCardLabel, type DueStatus } from '../../utils/dueStatus';
import { TaskPriorityIcon } from '../tasks/TaskPriorityIndicator';
import {
  boardDragSuppressedClick,
  useBoardCardDrag,
} from './useBoardCardDrag';
import type { ProjectSection } from './types';
import { useProjectContextMenu } from './useProjectContextMenu';

const COLUMN_WIDTH = 280;

const dueColor = (status: DueStatus): string =>
  status === 'overdue'
    ? color.dangerText
    : status === 'today'
      ? color.warningText
      : color.textTertiary;

/** Project colors are user data (6-digit hex); tint them for column fills. */
const tint = (hex: string, alpha: number): string =>
  `${hex}${Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, '0')}`;

const AddCardButton = ({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) => {
  const [hovered, setHovered] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onPress={onPress}
      style={[styles.addCard, hovered && styles.addCardHover]}
    >
      <Ionicons color={color.textTertiary} name="add" size={14} />
      <Text style={styles.addCardText}>{label}</Text>
    </Pressable>
  );
};

const Card = ({
  childCount,
  language,
  onMove,
  onOpen,
  onToggle,
  projectId,
  selected,
  today,
  todo,
}: {
  childCount: number;
  language: Language;
  onMove: (todoId: string, projectId: string, targetIndex: number) => void;
  onOpen: (id: string) => void;
  onToggle: (id: string) => void;
  projectId: string;
  selected: boolean;
  today: string;
  todo: Todo;
}) => {
  const [hovered, setHovered] = useState(false);
  const due = dueCardLabel(todo.scheduledDate, today, language);
  const drag = useBoardCardDrag({
    onMove,
    projectId,
    title: todo.title,
    todoId: todo.id,
  });
  return (
    <Pressable
      accessibilityRole="button"
      {...({
        dataSet: { lfBoardCard: todo.id },
        onPointerDown: drag.bind.onPointerDown,
      } as object)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onPress={() => {
        if (boardDragSuppressedClick()) {
          return;
        }
        onOpen(todo.id);
      }}
      style={[
        styles.card,
        hovered && styles.cardHover,
        selected && styles.cardSelected,
      ]}
    >
      <View style={styles.cardTop}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: todo.completed }}
          hitSlop={6}
          onPress={() => onToggle(todo.id)}
          style={[styles.check, todo.completed && styles.checkDone]}
        >
          {todo.completed ? (
            <Ionicons color={color.textOnAccent} name="checkmark" size={11} />
          ) : null}
        </Pressable>
        <View style={styles.cardDragHandle}>
          <Text
            numberOfLines={3}
            style={[styles.cardTitle, todo.completed && styles.cardTitleDone]}
          >
            {todo.title}
          </Text>
        </View>
      </View>
      <View style={styles.cardMeta}>
        <View style={styles.metaItem}>
          <Ionicons
            color={dueColor(due.status)}
            name={due.status === 'overdue' ? 'alert-circle' : 'calendar-outline'}
            size={12}
          />
          <Text style={[styles.metaText, { color: dueColor(due.status) }]}>
            {due.text}
            {todo.scheduledTime
              ? ` ${todo.scheduledTime}${
                  todo.scheduledEndTime ? `–${todo.scheduledEndTime}` : ''
                }`
              : ''}
          </Text>
        </View>
        {todo.priority !== 'none' ? (
          <TaskPriorityIcon priority={todo.priority} size={13} />
        ) : null}
        {childCount > 0 ? (
          <View style={styles.metaItem}>
            <Ionicons
              color={color.textTertiary}
              name="git-merge-outline"
              size={12}
            />
            <Text style={styles.metaText}>{childCount}</Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
};

/**
 * The column title doubles as the rename affordance: clicking the name edits
 * it in place, the ellipsis opens the project menu, and a right-click anywhere
 * on the header opens that menu at the cursor.
 */
const ColumnHeader = ({
  count,
  labels,
  onOpenMenu,
  onRename,
  section,
}: {
  count: number;
  labels: Translation['projects'];
  onOpenMenu: (projectId: string, position?: { x: number; y: number }) => void;
  onRename: (projectId: string, name: string) => void;
  section: ProjectSection;
}) => {
  const { targetRef } = useProjectContextMenu(
    section.id,
    onOpenMenu,
  );
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(section.name);
  const [hovered, setHovered] = useState(false);
  const [menuHovered, setMenuHovered] = useState(false);

  const startRename = () => {
    setDraft(section.name);
    setRenaming(true);
  };
  const commit = () => {
    if (!renaming) {
      return;
    }
    setRenaming(false);
    const name = draft.trim();
    if (name && name !== section.name) {
      onRename(section.id, name);
    }
  };
  const openMenuBelowHeader = () => {
    targetRef.current?.measureInWindow((x, y, width, height) => {
      onOpenMenu(section.id, {
        x: Math.max(12, x + width - 228),
        y: y + height + 6,
      });
    });
  };

  return (
    <View ref={targetRef} style={styles.columnHeader}>
      {renaming ? (
        <TextInput
          autoFocus
          maxLength={80}
          onBlur={commit}
          onChangeText={setDraft}
          onSubmitEditing={commit}
          selectTextOnFocus
          style={styles.columnNameInput}
          value={draft}
          {...({
            onKeyDown: (event: KeyboardEvent) => {
              if (event.key === 'Escape') {
                event.stopPropagation();
                setRenaming(false);
              }
            },
          } as object)}
        />
      ) : (
        <Pressable
          accessibilityLabel={labels.renameProject}
          accessibilityRole="button"
          onHoverIn={() => setHovered(true)}
          onHoverOut={() => setHovered(false)}
          onPress={startRename}
          style={styles.columnTitleArea}
        >
          <View
            style={[
              styles.columnPill,
              {
                backgroundColor: tint(
                  section.color,
                  hovered ? 0.26 : 0.16,
                ),
              },
            ]}
          >
            <View style={[styles.dot, { backgroundColor: section.color }]} />
            <Text numberOfLines={1} style={styles.columnName}>
              {section.name}
            </Text>
            {hovered ? (
              <Ionicons
                color={color.textTertiary}
                name="pencil-outline"
                size={11}
              />
            ) : null}
          </View>
        </Pressable>
      )}
      <View style={styles.columnHeaderRight}>
        <Text style={styles.columnCount}>{count}</Text>
        <Pressable
          accessibilityLabel={labels.projectActions}
          accessibilityRole="button"
          onHoverIn={() => setMenuHovered(true)}
          onHoverOut={() => setMenuHovered(false)}
          onPress={openMenuBelowHeader}
          style={[
            styles.columnMenuButton,
            menuHovered && styles.columnMenuButtonHovered,
          ]}
        >
          <Ionicons
            color={menuHovered ? color.textSecondary : color.textTertiary}
            name="ellipsis-horizontal"
            size={14}
          />
        </Pressable>
      </View>
    </View>
  );
};

/**
 * One column per Project, cards for its top-level tasks. Subtasks stay inside
 * their parent (shown as a count) so a column reads as a list of outcomes.
 */
const ProjectBoard = ({
  childCountByParent,
  labels,
  language,
  onAddTask,
  onMoveTask,
  onOpenProjectMenu,
  onOpenTask,
  onRenameProject,
  onToggleTask,
  sections,
  selectedTaskId,
  today,
}: {
  childCountByParent: Map<string, number>;
  labels: Translation['projects'];
  language: Language;
  onAddTask: (title: string, projectId: string) => void;
  onMoveTask: (todoId: string, projectId: string, targetIndex: number) => void;
  onOpenProjectMenu: (
    projectId: string,
    position?: { x: number; y: number },
  ) => void;
  onOpenTask: (id: string) => void;
  onRenameProject: (projectId: string, name: string) => void;
  onToggleTask: (id: string) => void;
  sections: ProjectSection[];
  selectedTaskId: string | null;
  today: string;
}) => {
  const [composerProject, setComposerProject] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const submit = (projectId: string) => {
    if (!draft.trim()) {
      return;
    }
    onAddTask(draft, projectId);
    // Stay open: adding several tasks to one column is the common case.
    setDraft('');
  };

  return (
    <ScrollView
      horizontal
      contentContainerStyle={styles.board}
      showsHorizontalScrollIndicator={false}
      style={styles.boardScroll}
    >
      {sections.map((section) => {
        const cards = section.todos.filter((todo) => todo.parentId === null);
        const composing = composerProject === section.id;
        return (
          <View
            key={section.id}
            {...({ dataSet: { lfBoardColumn: section.id } } as object)}
            style={[
              styles.column,
              { backgroundColor: tint(section.color, 0.07) },
            ]}
          >
            <ColumnHeader
              count={cards.length}
              labels={labels}
              onOpenMenu={onOpenProjectMenu}
              onRename={onRenameProject}
              section={section}
            />
            <ScrollView
              nestedScrollEnabled
              contentContainerStyle={styles.cards}
              showsVerticalScrollIndicator={false}
              style={styles.cardsScroll}
            >
              {cards.length === 0 && !composing ? (
                <Text style={styles.empty}>{labels.boardEmpty}</Text>
              ) : (
                cards.map((todo) => (
                  <Card
                    childCount={childCountByParent.get(todo.id) ?? 0}
                    key={todo.id}
                    language={language}
                    onMove={onMoveTask}
                    onOpen={onOpenTask}
                    projectId={section.id}
                    onToggle={onToggleTask}
                    selected={selectedTaskId === todo.id}
                    today={today}
                    todo={todo}
                  />
                ))
              )}
              {composing ? (
                <TextInput
                  autoFocus
                  blurOnSubmit={false}
                  onChangeText={setDraft}
                  onBlur={() => {
                    if (!draft.trim()) {
                      setComposerProject(null);
                    }
                  }}
                  onSubmitEditing={() => submit(section.id)}
                  placeholder={labels.addCard}
                  placeholderTextColor={color.textQuaternary}
                  returnKeyType="done"
                  style={styles.addInput}
                  value={draft}
                />
              ) : (
                <AddCardButton
                  label={labels.addCard}
                  onPress={() => {
                    setDraft('');
                    setComposerProject(section.id);
                  }}
                />
              )}
            </ScrollView>
          </View>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  boardScroll: {
    flex: 1,
  },
  board: {
    // Columns stretch to the board's height so their whole area accepts a
    // drop, not just the strip their cards happen to occupy.
    alignItems: 'stretch',
    flexGrow: 1,
    gap: 12,
    paddingBottom: 24,
  },
  column: {
    borderRadius: 14,
    maxHeight: '100%',
    padding: 8,
    width: COLUMN_WIDTH,
  },
  columnTitleArea: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    height: '100%',
    minWidth: 0,
    ...({ cursor: 'pointer' } as object),
  },
  columnHeaderRight: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  columnMenuButton: {
    alignItems: 'center',
    borderRadius: 6,
    height: 22,
    justifyContent: 'center',
    width: 22,
    ...({ cursor: 'pointer' } as object),
  },
  columnMenuButtonHovered: {
    backgroundColor: color.surfaceHover,
  },
  columnNameInput: {
    backgroundColor: color.surfaceSolid,
    borderColor: color.accentBorder,
    borderRadius: 8,
    borderWidth: 1,
    color: color.textPrimary,
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    height: 26,
    marginRight: 8,
    paddingHorizontal: 8,
    paddingVertical: 0,
  },
  columnHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 8,
    paddingHorizontal: 2,
  },
  columnPill: {
    alignItems: 'center',
    borderRadius: 999,
    flexDirection: 'row',
    gap: 6,
    maxWidth: COLUMN_WIDTH - 60,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  dot: {
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  columnName: {
    color: color.textPrimary,
    flexShrink: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  columnCount: {
    color: color.textTertiary,
    fontSize: 12,
    fontWeight: '500',
  },
  cardsScroll: {
    flexGrow: 0,
  },
  cards: {
    gap: 8,
  },
  card: {
    backgroundColor: color.surfaceSolid,
    borderColor: color.borderSubtle,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
    padding: 10,
    ...shadow.card,
    // The whole card is the drag surface; the CSS grab cursor says so.
    ...({ cursor: 'grab' } as object),
  },
  cardHover: {
    borderColor: color.borderDefault,
  },
  cardSelected: {
    borderColor: color.accentBorder,
  },
  cardTop: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 8,
  },
  check: {
    alignItems: 'center',
    borderColor: color.borderStrong,
    borderRadius: 5,
    borderWidth: 1.5,
    height: 16,
    justifyContent: 'center',
    marginTop: 1,
    width: 16,
  },
  checkDone: {
    backgroundColor: color.accent,
    borderColor: color.accent,
  },
  cardDragHandle: {
    flex: 1,
    minWidth: 0,
    // Web-only affordance; React Native's CursorValue union predates "grab".
    ...({ cursor: 'grab' } as object),
  },
  cardTitle: {
    color: color.textPrimary,
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
  cardTitleDone: {
    color: color.textQuaternary,
    textDecorationLine: 'line-through',
  },
  cardMeta: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    paddingLeft: 24,
  },
  metaItem: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 3,
  },
  metaText: {
    color: color.textTertiary,
    fontSize: 11,
    fontWeight: '500',
  },
  empty: {
    color: color.textQuaternary,
    fontSize: 12,
    paddingVertical: 6,
    textAlign: 'center',
  },
  addInput: {
    backgroundColor: color.surfaceSolid,
    borderColor: color.accentBorder,
    borderRadius: 8,
    borderWidth: 1,
    color: color.textPrimary,
    fontSize: 13,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  addCard: {
    alignItems: 'center',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  addCardHover: {
    backgroundColor: color.surfaceHover,
  },
  addCardText: {
    color: color.textTertiary,
    fontSize: 12,
    fontWeight: '500',
  },
});

export default ProjectBoard;
