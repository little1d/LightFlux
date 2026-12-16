import Ionicons from '@expo/vector-icons/Ionicons';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';

import { translations } from '../content';
import { useNativeTooltip } from '../hooks/useNativeTooltip';
import {
  DESKTOP_LAYOUT_BREAKPOINT,
  readingListMaxWidth,
} from '../config/layout';
import { trashDaysRemaining } from '../store/todoDomain';
import { useTodoStore } from '../store/todoStore';
import { fromDateKey } from '../utils/date';
import { useConfirmation } from './ui/ConfirmationProvider';
import { color } from '../theme';
import { type } from '../theme/typography';
import Button from './ui/Button';
import PageHeader from './ui/PageHeader';

/** Deletion within this many days is called out in the warning color. */
const SOON_DAYS = 3;

/**
 * The row's two actions. Restore is a quiet text button; delete forever is an
 * icon that only turns red under the pointer, so a column of identical buttons
 * no longer outweighs the titles. Both are labelled for screen readers and
 * delete still goes through the shared confirmation dialog.
 */
const RowActions = ({
  deleteLabel,
  onDelete,
  onRestore,
  restoreLabel,
  subject,
}: {
  deleteLabel: string;
  onDelete: () => void;
  onRestore: () => void;
  restoreLabel: string;
  subject: string;
}) => {
  const [restoreHovered, setRestoreHovered] = useState(false);
  const [deleteHovered, setDeleteHovered] = useState(false);
  // The delete control is icon-only; the tooltip names it on hover.
  const deleteRef = useNativeTooltip<View>(deleteLabel);
  return (
    <View style={styles.actions}>
      <Pressable
        accessibilityLabel={`${restoreLabel}: ${subject}`}
        accessibilityRole="button"
        onHoverIn={() => setRestoreHovered(true)}
        onHoverOut={() => setRestoreHovered(false)}
        onPress={onRestore}
        style={[styles.restore, restoreHovered && styles.restoreHovered]}
      >
        <Ionicons
          color={color.accentText}
          name="arrow-undo-outline"
          size={13}
        />
        <Text style={styles.restoreText}>{restoreLabel}</Text>
      </Pressable>
      <Pressable
        accessibilityLabel={`${deleteLabel}: ${subject}`}
        accessibilityRole="button"
        onHoverIn={() => setDeleteHovered(true)}
        onHoverOut={() => setDeleteHovered(false)}
        onPress={onDelete}
        ref={deleteRef}
        style={[styles.delete, deleteHovered && styles.deleteHovered]}
      >
        <Ionicons
          color={deleteHovered ? color.dangerText : color.textTertiary}
          name="trash-outline"
          size={15}
        />
      </Pressable>
    </View>
  );
};

const TrashScreen = ({
  onPreviewTask,
  selectedTaskId,
}: {
  onPreviewTask: (id: string) => void;
  selectedTaskId: string | null;
}) => {
  const requestConfirmation = useConfirmation();
  const {
    language,
    trashedTodos,
    trashedMilestones,
    restoreTodo,
    restoreMilestone,
    deleteTodoPermanently,
    deleteMilestonePermanently,
    emptyTrash,
    trashRetentionDays,
  } = useTodoStore(
    useShallow((state) => ({
      language: state.language,
      trashedTodos: state.trashedTodos,
      trashedMilestones: state.trashedMilestones,
      restoreTodo: state.restoreTodo,
      restoreMilestone: state.restoreMilestone,
      deleteTodoPermanently: state.deleteTodoPermanently,
      deleteMilestonePermanently: state.deleteMilestonePermanently,
      emptyTrash: state.emptyTrash,
      trashRetentionDays: state.trashRetentionDays,
    })),
  );
  const labels = translations[language];
  const locale = language === 'zh' ? 'zh-CN' : 'en-US';
  const { width } = useWindowDimensions();
  const [paneWidth, setPaneWidth] = useState(width);
  const compact = width < DESKTOP_LAYOUT_BREAKPOINT;
  const hasTrash =
    trashedTodos.length > 0 || trashedMilestones.length > 0;
  const now = Date.now();
  const retention = (trashedAt: number | null) => {
    if (trashedAt === null) return null;
    const days = trashDaysRemaining(trashedAt, trashRetentionDays, now);
    if (days === null) return null;
    return {
      soon: days <= SOON_DAYS,
      text: days === 0 ? labels.trash.deletingSoon : labels.trash.daysLeft(days),
    };
  };
  const trashedOn = (trashedAt: number | null) =>
    trashedAt === null
      ? ''
      : labels.trash.trashedOn(
          new Date(trashedAt).toLocaleDateString(locale, {
            day: 'numeric',
            month: 'short',
          }),
        );
  const retentionNotice =
    trashRetentionDays === null
      ? labels.trash.retentionOff
      : labels.trash.retentionNotice(trashRetentionDays);

  const requestPermanentDelete = (id: string) => {
    requestConfirmation({
      cancelText: labels.cancel,
      confirmText: labels.trash.deleteForever,
      message: labels.trash.deleteForeverMessage,
      onConfirm: () => deleteTodoPermanently(id),
      title: labels.trash.deleteForeverTitle,
    });
  };

  const requestPermanentMilestoneDelete = (id: string) => {
    requestConfirmation({
      cancelText: labels.cancel,
      confirmText: labels.trash.deleteForever,
      message: labels.trash.deleteMilestoneForeverMessage,
      onConfirm: () => deleteMilestonePermanently(id),
      title: labels.trash.deleteMilestoneForeverTitle,
    });
  };

  const requestEmptyTrash = () => {
    requestConfirmation({
      cancelText: labels.cancel,
      confirmText: labels.trash.emptyTrash,
      message: labels.trash.emptyTrashMessage,
      onConfirm: emptyTrash,
      title: labels.trash.emptyTrashTitle,
    });
  };

  const countdown = (trashedAt: number | null) => {
    const value = retention(trashedAt);
    if (!value) return null;
    return (
      <View style={styles.countdown}>
        <Ionicons
          color={value.soon ? color.warningText : color.textSecondary}
          name="hourglass-outline"
          size={12}
        />
        <Text
          style={[styles.countdownText, value.soon && styles.countdownTextSoon]}
        >
          {value.text}
        </Text>
      </View>
    );
  };

  return (
    <View
      onLayout={(event) => setPaneWidth(event.nativeEvent.layout.width)}
      style={styles.screen}
    >
      <ExpoStatusBar style="dark" />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            compact && styles.contentCompact,
          ]}
          showsVerticalScrollIndicator={false}
          style={[styles.scroll, { maxWidth: readingListMaxWidth(paneWidth) }]}
        >
          {!compact || hasTrash ? (
            <PageHeader
              actions={
                hasTrash ? (
                  <Button
                    icon="trash-outline"
                    label={labels.trash.emptyTrash}
                    onPress={requestEmptyTrash}
                    variant="danger"
                  />
                ) : null
              }
              compact={compact}
              style={{ paddingBottom: 14, paddingTop: 16 }}
              title={labels.trash.title}
            />
          ) : null}

          {hasTrash ? (
            <View accessibilityRole="text" style={styles.notice}>
              <Ionicons
                color={color.textSecondary}
                name={trashRetentionDays === null ? 'infinite-outline' : 'time-outline'}
                size={15}
              />
              <Text style={styles.noticeText}>{retentionNotice}</Text>
            </View>
          ) : null}

          {!hasTrash ? (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Ionicons color={color.accentText} name="trash-outline" size={24} />
              </View>
              <Text style={styles.emptyTitle}>{labels.trash.emptyTitle}</Text>
              <Text style={styles.emptyText}>{retentionNotice}</Text>
            </View>
          ) : (
            <>
              {trashedTodos.length > 0 ? (
                <View style={styles.section}>
                  <Text style={styles.sectionLabel}>
                    {labels.trash.tasksSection}
                    <Text style={styles.sectionCount}>  {trashedTodos.length}</Text>
                  </Text>
                  <View style={styles.list}>
                    {trashedTodos.map((todo, index) => {
                      const selected = selectedTaskId === todo.id;
                      const scheduled = `${fromDateKey(todo.scheduledDate).toLocaleDateString(
                        locale,
                        { month: 'short', day: 'numeric' },
                      )}${todo.scheduledTime ? ` ${todo.scheduledTime}` : ''}`;
                      return (
                        <View
                          key={todo.id}
                          style={[
                            styles.row,
                            index > 0 && styles.rowDivider,
                            Boolean(todo.parentId) && styles.rowNested,
                            selected && styles.rowSelected,
                          ]}
                        >
                          <Pressable
                            accessibilityLabel={`${labels.trash.preview}: ${todo.title}`}
                            accessibilityRole="button"
                            onPress={() => onPreviewTask(todo.id)}
                            style={styles.rowMain}
                          >
                            <Text numberOfLines={1} style={styles.rowTitle}>
                              {todo.parentId ? '↳ ' : ''}
                              {todo.title}
                            </Text>
                            <Text numberOfLines={1} style={styles.rowMeta}>
                              {scheduled}
                              {todo.trashedAt !== null
                                ? `  ·  ${trashedOn(todo.trashedAt)}`
                                : ''}
                            </Text>
                          </Pressable>
                          {countdown(todo.trashedAt)}
                          <RowActions
                            deleteLabel={labels.trash.deleteForever}
                            onDelete={() => requestPermanentDelete(todo.id)}
                            onRestore={() => restoreTodo(todo.id)}
                            restoreLabel={labels.trash.restore}
                            subject={todo.title}
                          />
                        </View>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              {trashedMilestones.length > 0 ? (
                <View style={styles.section}>
                  <Text style={styles.sectionLabel}>
                    {labels.trash.milestonesSection}
                    <Text style={styles.sectionCount}>  {trashedMilestones.length}</Text>
                  </Text>
                  <View style={styles.list}>
                    {trashedMilestones.map((milestone, index) => (
                      <View
                        key={milestone.id}
                        style={[styles.row, index > 0 && styles.rowDivider]}
                      >
                        <View
                          style={[
                            styles.milestoneIcon,
                            { backgroundColor: `${milestone.color}20` },
                          ]}
                        >
                          <Ionicons
                            color={milestone.color}
                            name={
                              milestone.icon as React.ComponentProps<
                                typeof Ionicons
                              >['name']
                            }
                            size={15}
                          />
                        </View>
                        <View style={styles.rowMain}>
                          <Text numberOfLines={1} style={styles.rowTitle}>
                            {milestone.title}
                          </Text>
                          <Text numberOfLines={1} style={styles.rowMeta}>
                            {labels.milestones.templates[milestone.type]}
                            {milestone.dateRule.calendar === 'lunar'
                              ? `  ·  ${labels.milestones.lunarDate}`
                              : ''}
                            {milestone.trashedAt !== null
                              ? `  ·  ${trashedOn(milestone.trashedAt)}`
                              : ''}
                          </Text>
                        </View>
                        {countdown(milestone.trashedAt)}
                        <RowActions
                          deleteLabel={labels.trash.deleteForever}
                          onDelete={() =>
                            requestPermanentMilestoneDelete(milestone.id)
                          }
                          onRestore={() => restoreMilestone(milestone.id)}
                          restoreLabel={labels.trash.restore}
                          subject={milestone.title}
                        />
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scroll: {
    alignSelf: 'center',
    width: '100%',
  },
  content: {
    paddingBottom: 32,
    paddingHorizontal: 24,
  },
  contentCompact: {
    paddingHorizontal: 16,
    paddingTop: 70,
  },
  notice: {
    alignItems: 'center',
    backgroundColor: color.surfaceSunken,
    borderRadius: 10,
    flexDirection: 'row',
    gap: 8,
    marginBottom: 22,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  noticeText: {
    ...type.caption,
    color: color.textSecondary,
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  section: {
    marginBottom: 26,
  },
  sectionLabel: {
    color: color.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  sectionCount: {
    color: color.textTertiary,
    fontSize: 13,
    fontWeight: '500',
  },
  // One quiet card per section with hairline dividers, instead of a bordered
  // box around every row.
  list: {
    backgroundColor: color.surfaceCard,
    borderColor: color.borderSubtle,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
    minHeight: 60,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  rowDivider: {
    borderTopColor: color.borderSubtle,
    borderTopWidth: 1,
  },
  rowNested: {
    paddingLeft: 36,
  },
  rowSelected: {
    backgroundColor: color.accentSoft,
  },
  rowMain: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  rowTitle: {
    color: color.textPrimary,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
  },
  rowMeta: {
    ...type.caption,
    color: color.textSecondary,
  },
  milestoneIcon: {
    alignItems: 'center',
    borderRadius: 9,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  countdown: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
    minWidth: 92,
  },
  countdownText: {
    color: color.textSecondary,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    fontWeight: '500',
  },
  countdownTextSoon: {
    color: color.warningText,
    fontWeight: '600',
  },
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  restore: {
    alignItems: 'center',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 4,
    height: 30,
    paddingHorizontal: 10,
    ...({ cursor: 'pointer' } as object),
  },
  restoreHovered: {
    backgroundColor: color.accentSoft,
  },
  restoreText: {
    color: color.accentText,
    fontSize: 13,
    fontWeight: '500',
  },
  delete: {
    alignItems: 'center',
    borderRadius: 8,
    height: 30,
    justifyContent: 'center',
    width: 30,
    ...({ cursor: 'pointer' } as object),
  },
  deleteHovered: {
    backgroundColor: color.dangerSoft,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 360,
    paddingHorizontal: 32,
  },
  emptyIcon: {
    alignItems: 'center',
    backgroundColor: color.accentSoft,
    borderRadius: 18,
    height: 56,
    justifyContent: 'center',
    marginBottom: 14,
    width: 56,
  },
  emptyTitle: {
    color: color.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  emptyText: {
    color: color.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
    textAlign: 'center',
  },
});

export default TrashScreen;
