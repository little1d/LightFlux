import Ionicons from '@expo/vector-icons/Ionicons';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import React from 'react';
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
import { DESKTOP_LAYOUT_BREAKPOINT } from '../config/layout';
import { trashDaysRemaining } from '../store/todoDomain';
import { useTodoStore } from '../store/todoStore';
import { fromDateKey } from '../utils/date';
import { useConfirmation } from './ui/ConfirmationProvider';
import { color } from '../theme';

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
  const { width } = useWindowDimensions();
  const compact = width < DESKTOP_LAYOUT_BREAKPOINT;
  const hasTrash =
    trashedTodos.length > 0 || trashedMilestones.length > 0;
  const now = Date.now();
  const retentionLabel = (trashedAt: number | null) => {
    if (trashedAt === null) return '';
    const days = trashDaysRemaining(trashedAt, trashRetentionDays, now);
    if (days === null) return '';
    return ` · ${days === 0 ? labels.trash.deletingSoon : labels.trash.daysLeft(days)}`;
  };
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

  return (
    <View className="flex-1" style={{ backgroundColor: color.bgCanvas }}>
      <ExpoStatusBar style="dark" />
      <SafeAreaView className="flex-1">
        <ScrollView
          contentContainerStyle={[
            styles.content,
            compact && styles.contentCompact,
          ]}
          showsVerticalScrollIndicator={false}
          style={styles.scroll}
        >
          {!compact || hasTrash ? (
            <View className="flex-row items-center justify-between pb-5 pt-4">
              {!compact ? (
                <View>
                  <Text className="text-[24px] font-semibold" style={{ color: color.textPrimary }}>
                    {labels.trash.title}
                  </Text>
                </View>
              ) : (
                <View />
              )}
              <View className="flex-row items-center">
                {hasTrash ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={requestEmptyTrash}
                    style={({ pressed }) => ({
                      alignItems: 'center', justifyContent: 'center', borderRadius: 11, borderWidth: 1, height: 36, paddingHorizontal: 12,
                      backgroundColor: pressed ? color.dangerSoft : 'transparent',
                      borderColor: color.dangerBorder,
                      opacity: pressed ? 0.8 : 1,
                    })}
                  >
                    <Text className="text-xs font-semibold" style={{ color: color.dangerText }}>
                      {labels.trash.emptyTrash}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}

          {hasTrash ? (
            <View
              accessibilityRole="text"
              className="mb-4 flex-row items-center px-1"
            >
              <Ionicons
                color={color.textTertiary}
                name={trashRetentionDays === null ? 'infinite-outline' : 'time-outline'}
                size={13}
              />
              <Text className="ml-1.5 text-[11px]" style={{ color: color.textTertiary }}>
                {retentionNotice}
              </Text>
            </View>
          ) : null}

          {!hasTrash ? (
            <View className="min-h-[360px] items-center justify-center px-8">
              <View className="mb-4 h-16 w-16 items-center justify-center rounded-[24px]" style={{ backgroundColor: color.accentSoft }}>
                <Text className="text-[28px]" style={{ color: color.accentText }}>⌫</Text>
              </View>
              <Text className="text-[17px] font-semibold" style={{ color: color.textPrimary }}>
                {labels.trash.emptyTitle}
              </Text>
              <Text className="mt-2 text-center text-[12px]" style={{ color: color.textTertiary }}>
                {retentionNotice}
              </Text>
            </View>
          ) : (
            <>
              {trashedTodos.length > 0 ? (
                <View className="mb-5">
                  <Text className="mb-2 px-1 text-[11px] font-semibold" style={{ color: color.textSecondary }}>
                    {labels.trash.tasksSection} · {trashedTodos.length}
                  </Text>
                  {trashedTodos.map((todo) => (
                    <View
                      className={`mb-1 flex-row items-center rounded-[12px] px-3 py-2 ${
                        todo.parentId ? 'ml-6 min-h-[40px]' : 'min-h-[46px]'
                      } ${selectedTaskId === todo.id ? '' : 'border'}`}
                      key={todo.id}
                      style={
                        selectedTaskId === todo.id
                          ? { backgroundColor: color.accentSoft }
                          : { borderColor: color.borderSubtle }
                      }
                    >
                      {todo.parentId ? (
                        <Text className="mr-2 text-[13px]" style={{ color: color.textQuaternary }}>
                          ↳
                        </Text>
                      ) : null}
                      <Pressable
                        accessibilityLabel={`${labels.trash.preview}: ${todo.title}`}
                        accessibilityRole="button"
                        className="flex-1 py-0.5"
                        onPress={() => onPreviewTask(todo.id)}
                      >
                        <Text
                          className="text-[13px] font-semibold" style={{ color: color.textSecondary }}
                          numberOfLines={1}
                        >
                          {todo.title}
                        </Text>
                        <Text className="mt-0.5 text-[9px]" style={{ color: color.textTertiary }}>
                          {fromDateKey(todo.scheduledDate).toLocaleDateString(
                            language === 'zh' ? 'zh-CN' : 'en-US',
                            { month: 'short', day: 'numeric' },
                          )}
                          {todo.scheduledTime
                            ? ` · ${todo.scheduledTime}`
                            : ''}
                          {retentionLabel(todo.trashedAt)}
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityLabel={`${labels.trash.restore}: ${todo.title}`}
                        accessibilityRole="button"
                        className="h-7 items-center justify-center rounded-[9px] px-2.5" style={{ backgroundColor: color.accentSoftHover }}
                        onPress={() => restoreTodo(todo.id)}
                      >
                        <Text className="text-[10px] font-semibold" style={{ color: color.accentText }}>
                          {labels.trash.restore}
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityLabel={`${labels.trash.deleteForever}: ${todo.title}`}
                        accessibilityRole="button"
                        className="ml-1.5 h-7 w-7 items-center justify-center rounded-[9px]" style={{ backgroundColor: color.dangerSoft }}
                        onPress={() => requestPermanentDelete(todo.id)}
                      >
                        <Text className="text-[12px] font-semibold" style={{ color: color.dangerText }}>
                          ×
                        </Text>
                      </Pressable>
                    </View>
                  ))}
                </View>
              ) : null}

              {trashedMilestones.length > 0 ? (
                <View>
                  <Text className="mb-2 px-1 text-[11px] font-semibold" style={{ color: color.textSecondary }}>
                    {labels.trash.milestonesSection} ·{' '}
                    {trashedMilestones.length}
                  </Text>
                  {trashedMilestones.map((milestone) => (
                    <View
                      className="mb-1 min-h-[52px] flex-row items-center rounded-[12px] border px-3 py-2" style={{ borderColor: color.borderDefault }}
                      key={milestone.id}
                    >
                      <View
                        className="mr-2.5 h-8 w-8 items-center justify-center rounded-[10px]"
                        style={{ backgroundColor: `${milestone.color}20` }}
                      >
                        <Ionicons
                          color={milestone.color}
                          name={
                            milestone.icon as React.ComponentProps<
                              typeof Ionicons
                            >['name']
                          }
                          size={16}
                        />
                      </View>
                      <View className="flex-1 py-1">
                        <Text
                          className="text-[13px] font-semibold" style={{ color: color.textSecondary }}
                          numberOfLines={1}
                        >
                          {milestone.title}
                        </Text>
                        <Text className="mt-0.5 text-[9px]" style={{ color: color.textTertiary }}>
                          {labels.milestones.templates[milestone.type]}
                          {milestone.dateRule.calendar === 'lunar'
                            ? ` · ${labels.milestones.lunarDate}`
                            : ''}
                          {retentionLabel(milestone.trashedAt)}
                        </Text>
                      </View>
                      <Pressable
                        accessibilityLabel={`${labels.trash.restore}: ${milestone.title}`}
                        accessibilityRole="button"
                        className="h-7 items-center justify-center rounded-[9px] px-2.5" style={{ backgroundColor: color.accentSoftHover }}
                        onPress={() => restoreMilestone(milestone.id)}
                      >
                        <Text className="text-[10px] font-semibold" style={{ color: color.accentText }}>
                          {labels.trash.restore}
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityLabel={`${labels.trash.deleteForever}: ${milestone.title}`}
                        accessibilityRole="button"
                        className="ml-1.5 h-7 w-7 items-center justify-center rounded-[9px]" style={{ backgroundColor: color.dangerSoft }}
                        onPress={() =>
                          requestPermanentMilestoneDelete(milestone.id)
                        }
                      >
                        <Text className="text-[12px] font-semibold" style={{ color: color.dangerText }}>
                          ×
                        </Text>
                      </Pressable>
                    </View>
                  ))}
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
  scroll: {
    alignSelf: 'center',
    maxWidth: 760,
    width: '100%',
  },
  content: {
    paddingBottom: 28,
    paddingHorizontal: 20,
  },
  contentCompact: {
    paddingTop: 70,
  },
});

export default TrashScreen;
