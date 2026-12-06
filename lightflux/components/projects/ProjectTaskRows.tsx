import { Text, TextInput, View } from 'react-native';

import { inputAccentProps } from '../../config/input';
import InlineTaskTitle from '../tasks/InlineTaskTitle';
import TaskIndicators from '../tasks/TaskIndicators';
import TaskPriorityIndicator, {
  TASK_PRIORITY_THEME,
} from '../tasks/TaskPriorityIndicator';
import {
  TaskCheckbox,
  TaskMoreButton,
  TaskNestingIndicator,
} from '../tasks/TaskRowControls';
import { TASK_SELECTED_ROW_STYLE } from '../tasks/TaskSelectionMarker';
import {
  OpenTaskMenu,
  useTaskContextMenu,
} from '../tasks/useTaskContextMenu';
import { Todo } from '../../types/todo';
import { color, shadow } from '../../theme';

export const InlineTaskComposer = ({
  draft,
  nested,
  onCancel,
  onChange,
  onSubmit,
  placeholder,
}: {
  draft: string;
  nested: boolean;
  onCancel: () => void;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder: string;
}) => (
  <View
    className={`${nested ? 'ml-6 min-h-[34px]' : 'min-h-[40px]'} my-0.5 flex-row items-center rounded-[10px] border px-2`}
    nativeID="inline-task-composer"
    // The composer must not look like a selected row: it uses an input fill
    // (solid surface) with the accent only on its border, so an open composer
    // and the task open in the details pane never read as two selections.
    style={{
      backgroundColor: color.surfaceSolid,
      borderColor: color.accentBorder,
      ...shadow.card,
    }}
    testID="lf-composer"
  >
    {nested ? (
      <Text className="mr-1.5 text-[12px]" style={{ color: color.textTertiary }}>↳</Text>
    ) : null}
    <View className="h-5 w-5 rounded-[7px] border-[1.5px]" style={{ borderColor: color.borderStrong }} />
    <TextInput
      {...inputAccentProps}
      accessibilityLabel={placeholder}
      autoFocus
      className="ml-3 h-8 flex-1 border-0 bg-transparent px-1 py-0 text-[13px] font-semibold" style={{ color: color.textPrimary }}
      maxLength={160}
      onBlur={() => {
        // 点到其他地方且没有输入内容时，自动收起这一行，避免空输入框残留。
        if (!draft.trim()) {
          onCancel();
        }
      }}
      onChangeText={onChange}
      onKeyPress={(event) => {
        if (event.nativeEvent.key === 'Escape') {
          onCancel();
        }
      }}
      onSubmitEditing={onSubmit}
      placeholder={placeholder}
      placeholderTextColor={color.textTertiary}
      returnKeyType="done"
      value={draft}
    />
  </View>
);

export const ProjectTask = ({
  childCount,
  editLabel,
  markActive,
  markComplete,
  moreActionsLabel,
  nested,
  onCreateNext,
  onEdit,
  onOpenMenu,
  onRename,
  onToggle,
  selected,
  todo,
}: {
  childCount: number;
  editLabel: string;
  markActive: string;
  markComplete: string;
  moreActionsLabel: string;
  nested: boolean;
  onCreateNext: () => void;
  onEdit: (id: string) => void;
  onOpenMenu: OpenTaskMenu;
  onRename: (id: string, title: string) => void;
  onToggle: (id: string) => void;
  selected: boolean;
  todo: Todo;
}) => {
  const { targetRef, openFromButton } = useTaskContextMenu(
    todo.id,
    onOpenMenu,
  );

  return (
    <View
      accessibilityState={{ selected }}
      // Hovering a row reveals its "more" button (see webBaseStyles.ts).
      {...({ dataSet: { lfTaskRow: '' } } as object)}
      className={`${nested ? 'ml-6 min-h-[34px] px-2' : 'min-h-[40px] px-2'} flex-row items-center border-b ${
        selected ? (nested ? 'rounded-[8px]' : 'rounded-[12px]') : ''
      }`}
      nativeID={`project-task-${todo.id}`}
      ref={targetRef}
      testID="lf-row-in"
      style={[
        selected
          ? { backgroundColor: color.accentSoft, borderColor: 'transparent' }
          : { borderColor: color.borderSubtle },
        !selected &&
          todo.priority !== 'none' && {
            backgroundColor:
              TASK_PRIORITY_THEME[todo.priority].rowBackground,
          },
        selected && TASK_SELECTED_ROW_STYLE,
      ]}
    >
      {nested ? <TaskNestingIndicator /> : null}
      <TaskCheckbox
        completed={todo.completed}
        markActive={markActive}
        markComplete={markComplete}
        onPress={() => onToggle(todo.id)}
        uncheckedBorderColor={color.borderStrong}
      />
      <InlineTaskTitle
        editLabel={editLabel}
        nested={nested}
        onCreateNext={onCreateNext}
        onOpenDetails={() => onEdit(todo.id)}
        onRename={(title) => onRename(todo.id, title)}
        todo={todo}
      />
      <TaskPriorityIndicator priority={todo.priority} />
      <TaskIndicators childCount={childCount} todo={todo} />
      <TaskMoreButton
        label={moreActionsLabel}
        onPress={openFromButton}
      />
    </View>
  );
};
