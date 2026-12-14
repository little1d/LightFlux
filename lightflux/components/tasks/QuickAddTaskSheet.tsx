import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';

import { inputAccentProps } from '../../config/input';
import { translations } from '../../content';
import { DESKTOP_LAYOUT_BREAKPOINT } from '../../config/layout';
import { useWebVisualViewport } from '../../hooks/useWebVisualViewport';
import { useTodoStore } from '../../store/todoStore';
import { INBOX_PROJECT_ID, TodoPriority } from '../../types/todo';
import { fromDateKey, todayKey } from '../../utils/date';
import Button from '../ui/Button';
import DatePicker from '../ui/DatePicker';
import IconButton from '../ui/IconButton';
import { TASK_PRIORITY_THEME, TaskPriorityIcon } from './TaskPriorityIndicator';
import { color, shadow } from '../../theme';

type Picker = 'date' | 'project' | 'priority' | null;

const QuickAddTaskSheet = ({
  initialDate,
  initialEndTime,
  initialTime,
  onClose,
  visible,
}: {
  initialDate?: string;
  initialEndTime?: string;
  initialTime?: string;
  onClose: () => void;
  visible: boolean;
}) => {
  const inputRef = useRef<TextInput>(null);
  const { width } = useWindowDimensions();
  const webViewportFrame = useWebVisualViewport(visible);
  const wide = width >= DESKTOP_LAYOUT_BREAKPOINT;
  const {
    addTodo,
    projects,
    language,
  } = useTodoStore(
    useShallow((state) => ({
      addTodo: state.addTodo,
      projects: state.projects,
      language: state.language,
    })),
  );
  const labels = translations[language];
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayKey());
  const [time, setTime] = useState<string | null>(null);
  const [endTime, setEndTime] = useState<string | null>(null);
  const [projectId, setProjectId] = useState(INBOX_PROJECT_ID);
  const [priority, setPriority] = useState<TodoPriority>('none');
  const [picker, setPicker] = useState<Picker>(null);
  const orderedProjects = [...projects].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.createdAt - b.createdAt,
  );

  useEffect(() => {
    if (!visible) {
      return;
    }

    setDate(initialDate ?? todayKey());
    setTime(initialTime ?? null);
    setEndTime(initialEndTime ?? null);
  }, [initialDate, initialEndTime, initialTime, visible]);

  if (!visible) {
    return null;
  }

  const resetAndClose = () => {
    setTitle('');
    setDate(todayKey());
    setTime(null);
    setEndTime(null);
    setProjectId(INBOX_PROJECT_ID);
    setPriority('none');
    setPicker(null);
    onClose();
  };
  const create = () => {
    if (!title.trim()) {
      inputRef.current?.focus();
      return;
    }
    addTodo({
      title,
      scheduledDate: date,
      scheduledTime: time,
      scheduledEndTime: endTime,
      projectId,
      priority,
    });
    resetAndClose();
  };
  const dateLabel = fromDateKey(date).toLocaleDateString(
    language === 'zh' ? 'zh-CN' : 'en-US',
    { day: 'numeric', month: 'short', weekday: 'short' },
  );
  const projectLabel =
    orderedProjects.find((project) => project.id === projectId)?.name ??
    labels.projects.inbox;
  const webViewportStyle: ViewStyle | undefined = webViewportFrame
    ? {
        height: webViewportFrame.height,
        left: 0,
        position: 'absolute',
        right: 0,
        top: webViewportFrame.offsetTop,
      }
    : undefined;
  // A short window (the preview at 480px tall) would push the title and input
  // off the top once the date picker opens. Cap the panel against the space the
  // sheet actually has instead of a fixed 320px.
  const pickerMaxHeight = webViewportFrame
    ? Math.max(140, Math.min(320, Math.round(webViewportFrame.height * 0.4)))
    : 320;

  return (
    <Modal
      animationType={Platform.OS === 'web' ? 'none' : 'slide'}
      onRequestClose={resetAndClose}
      presentationStyle="overFullScreen"
      transparent
      visible
    >
      <View style={[styles.overlay, webViewportStyle]}>
        <Pressable
          accessibilityLabel={labels.cancel}
          // Tapping the scrim dismisses an empty sheet. Once something is
          // typed it stays open, so a stray tap never throws a title away.
          onPress={() => {
            if (title.trim()) {
              inputRef.current?.focus();
              return;
            }
            resetAndClose();
          }}
          style={StyleSheet.absoluteFill}
        />
        <KeyboardAvoidingView
          pointerEvents="box-none"
          style={styles.keyboardAvoider}
        >
          <SafeAreaView
            edges={['bottom']}
            style={[styles.safeArea, wide && styles.safeAreaWide]}
          >
            <View style={[styles.sheet, wide && styles.sheetWide]}>
              <View style={styles.header}>
                <Text style={styles.title}>{labels.addTask}</Text>
                <IconButton
                  icon="close"
                  label={labels.cancel}
                  onPress={resetAndClose}
                  showTooltip={false}
                  size="small"
                  variant="transparent"
                />
              </View>

              <TextInput
                {...inputAccentProps}
                accessibilityLabel={labels.inputPlaceholder}
                autoFocus
                maxLength={160}
                onChangeText={setTitle}
                onSubmitEditing={create}
                placeholder={labels.inputPlaceholder}
                placeholderTextColor={color.textTertiary}
                ref={inputRef}
                returnKeyType="done"
                style={styles.input}
                value={title}
              />

              <View style={styles.pickerRow}>
                <PickerButton
                  active={picker === 'date'}
                  icon="calendar-outline"
                  label={dateLabel}
                  onPress={() =>
                    setPicker((current) =>
                      current === 'date' ? null : 'date',
                    )
                  }
                />
                <PickerButton
                  active={picker === 'project'}
                  icon="folder-outline"
                  label={projectLabel}
                  onPress={() =>
                    setPicker((current) =>
                      current === 'project' ? null : 'project',
                    )
                  }
                />
                <PickerButton
                  active={picker === 'priority'}
                  icon="flag-outline"
                  label={labels.taskMenu.priorityOptions[priority]}
                  onPress={() =>
                    setPicker((current) =>
                      current === 'priority' ? null : 'priority',
                    )
                  }
                  tint={
                    priority === 'none'
                      ? undefined
                      : TASK_PRIORITY_THEME[priority].color
                  }
                />
                {time ? (
                  <View style={styles.timeChip}>
                    <Ionicons
                      color={color.accentText}
                      name="time-outline"
                      size={15}
                    />
                    <Text style={styles.timeChipText}>
                      {endTime ? `${time}–${endTime}` : time}
                    </Text>
                  </View>
                ) : null}
              </View>

              {picker === 'date' ? (
                // The sheet sits at the bottom of the screen, so the picker is
                // capped and scrolls rather than pushing the sheet off-screen
                // on a short viewport with the keyboard open.
                <ScrollView
                  contentContainerStyle={styles.pickerPanelContent}
                  style={[styles.pickerPanel, { maxHeight: pickerMaxHeight }]}
                >
                  <DatePicker
                    language={language}
                    labels={labels}
                    onSelect={(key) => {
                      setDate(key);
                      setPicker(null);
                    }}
                    shortcuts
                    value={date}
                  />
                </ScrollView>
              ) : null}

              {picker === 'project' ? (
                <ScrollView
                  contentContainerStyle={styles.optionList}
                  style={styles.optionPanel}
                >
                  {orderedProjects.map((project) => (
                    <OptionRow
                      key={project.id}
                      label={project.name}
                      onPress={() => {
                        setProjectId(project.id);
                        setPicker(null);
                      }}
                      selected={project.id === projectId}
                    />
                  ))}
                </ScrollView>
              ) : null}

              {picker === 'priority' ? (
                <View style={styles.optionPanel}>
                  {(['none', 'high', 'medium', 'low'] as TodoPriority[]).map(
                    (item) => (
                      <OptionRow
                        icon={<TaskPriorityIcon priority={item} size={16} />}
                        key={item}
                        label={labels.taskMenu.priorityOptions[item]}
                        onPress={() => {
                          setPriority(item);
                          setPicker(null);
                        }}
                        selected={item === priority}
                      />
                    ),
                  )}
                </View>
              ) : null}

              <View style={styles.footer}>
                <Button
                  disabled={!title.trim()}
                  label={labels.addTask}
                  onPress={create}
                />
              </View>
            </View>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const PickerButton = ({
  active,
  icon,
  label,
  onPress,
  tint,
}: {
  active: boolean;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  tint?: string;
}) => (
  <Pressable
    accessibilityLabel={label}
    accessibilityRole="button"
    onPress={onPress}
    style={[styles.pickerButton, active && styles.pickerButtonActive]}
  >
    <Ionicons color={tint ?? color.textSecondary} name={icon} size={15} />
    <Text numberOfLines={1} style={styles.pickerLabel}>
      {label}
    </Text>
    <Ionicons color={color.textTertiary} name="chevron-down" size={13} />
  </Pressable>
);

const OptionRow = ({
  icon,
  label,
  onPress,
  selected,
}: {
  icon?: React.ReactNode;
  label: string;
  onPress: () => void;
  selected: boolean;
}) => (
  <Pressable
    accessibilityRole="button"
    onPress={onPress}
    style={[styles.option, selected && styles.optionSelected]}
  >
    {icon ? <View style={styles.optionIcon}>{icon}</View> : null}
    <Text numberOfLines={1} style={styles.optionLabel}>
      {label}
    </Text>
    {selected ? (
      <Ionicons color={color.accentText} name="checkmark" size={17} />
    ) : null}
  </Pressable>
);

const styles = StyleSheet.create({
  overlay: {
    // The sheet is opaque; the scrim is what makes it read as a layer above
    // the page. Without it the floating add button and tab bar stay visible
    // beside the sheet and look like they are on top of it.
    backgroundColor: color.bgScrim,
    flex: 1,
    justifyContent: 'flex-end',
  },
  keyboardAvoider: {
    justifyContent: 'flex-end',
  },
  safeArea: {
    width: '100%',
  },
  safeAreaWide: {
    alignItems: 'center',
  },
  sheet: {
    // Opaque on purpose: surfaceSunken is a 4% tint meant for wells inside a
    // card, and as a sheet fill it let the tab bar and the add button show
    // through, which read as a stacking bug.
    backgroundColor: color.surfaceSolid,
    borderColor: color.borderDefault,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
    ...shadow.float,
  },
  sheetWide: {
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    marginBottom: 24,
    maxWidth: 520,
    width: '100%',
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  title: {
    color: color.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  input: {
    backgroundColor: color.surfaceSolid,
    borderColor: color.borderDefault,
    borderRadius: 12,
    borderWidth: 1,
    color: color.textPrimary,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 13,
  },
  pickerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  timeChip: {
    alignItems: 'center',
    backgroundColor: color.accentSoft,
    borderColor: color.accentBorder,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 8,
  },
  timeChipText: {
    color: color.accentText,
    fontSize: 12,
    fontWeight: '600',
  },
  pickerButton: {
    alignItems: 'center',
    backgroundColor: color.surfacePressed,
    borderColor: color.borderDefault,
    borderRadius: 9,
    borderWidth: 1,
    flex: 1,
    flexBasis: 112,
    flexDirection: 'row',
    minWidth: 112,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  pickerButtonActive: {
    backgroundColor: color.accentSoft,
    borderColor: color.accentBorder,
  },
  pickerLabel: {
    color: color.textSecondary,
    flex: 1,
    fontSize: 10,
    fontWeight: '600',
    marginHorizontal: 5,
  },
  pickerPanel: {
    backgroundColor: color.surfaceSolid,
    borderColor: color.borderDefault,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 10,
    maxHeight: 320,
  },
  pickerPanelContent: {
    padding: 8,
  },
  optionPanel: {
    backgroundColor: color.surfaceSolid,
    borderColor: color.borderDefault,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 10,
    maxHeight: 188,
  },
  optionList: {
    padding: 5,
  },
  option: {
    alignItems: 'center',
    borderRadius: 8,
    flexDirection: 'row',
    minHeight: 38,
    paddingHorizontal: 10,
  },
  optionSelected: {
    backgroundColor: color.accentSoft,
  },
  optionIcon: {
    marginRight: 9,
  },
  optionLabel: {
    color: color.textSecondary,
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'flex-end',
    marginTop: 12,
    paddingBottom: 12,
  },
});

export default QuickAddTaskSheet;
