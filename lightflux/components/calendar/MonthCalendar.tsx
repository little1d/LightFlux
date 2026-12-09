import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { translations } from '../../content';
import { monthGrid, toDateKey } from '../../utils/date';
import type { Language, Todo } from '../../types/todo';
import { color, shadow } from '../../theme';
import { DEFAULT_PROJECT_COLOR } from '../../theme/palette';
import CalendarDay from './CalendarDay';
import CalendarTask from './CalendarTask';
import type { OpenTaskMenu } from '../tasks/useTaskContextMenu';

/**
 * Month grid plus the agenda for the selected day. The page header (month
 * title, view switch, arrows) lives in CalendarScreen, so both views share it.
 */
const MonthCalendar = ({
  childCountByParent,
  language,
  onEditTask,
  onOpenTaskMenu,
  onSelectDate,
  projectColors,
  selectedDate,
  selectedTaskId,
  showProjectColor,
  tasksByDate,
  today,
  toggleTodo,
  viewportWidth,
  visibleMonth,
}: {
  childCountByParent: Map<string, number>;
  language: Language;
  onEditTask: (id: string) => void;
  onOpenTaskMenu: OpenTaskMenu;
  onSelectDate: (date: Date) => void;
  projectColors: Map<string, string>;
  selectedDate: string;
  selectedTaskId: string | null;
  showProjectColor: boolean;
  tasksByDate: Map<string, Todo[]>;
  today: string;
  toggleTodo: (id: string) => void;
  viewportWidth: number;
  visibleMonth: Date;
}) => {
  const labels = translations[language];
  const [hoveredTask, setHoveredTask] = useState<string | null>(null);
  const showTaskTitles = viewportWidth >= 600;
  const days = useMemo(() => monthGrid(visibleMonth), [visibleMonth]);
  // Seven cells per row split the measured width evenly via flex.
  const weeks = useMemo(() => {
    const result: Date[][] = [];
    for (let index = 0; index < days.length; index += 7) {
      result.push(days.slice(index, index + 7));
    }
    return result;
  }, [days]);
  const selectedTodos = tasksByDate.get(selectedDate) ?? [];
  const selectedDateObject = new Date(
    Number(selectedDate.slice(0, 4)),
    Number(selectedDate.slice(5, 7)) - 1,
    Number(selectedDate.slice(8, 10)),
  );
  const agendaDateTitle =
    language === 'zh'
      ? `${selectedDateObject.getMonth() + 1}月${selectedDateObject.getDate()}日 ${selectedDateObject.toLocaleDateString('zh-CN', { weekday: 'short' })}`
      : selectedDateObject.toLocaleDateString('en-US', {
          day: 'numeric',
          month: 'short',
          weekday: 'short',
        });

  return (
    <View style={styles.workspace}>
      <View style={styles.calendarCard}>
              <View style={styles.weekdayHeader}>
                {labels.calendar.weekdays.map((weekday, index) => {
                  const isWeekend = index === 0 || index === 6;
                  return (
                    <View
                      key={weekday}
                      style={[styles.weekColumn, styles.weekdayCell]}
                    >
                      <Text
                        style={[
                          styles.weekdayText,
                          isWeekend && styles.weekdayTextWeekend,
                        ]}
                      >
                        {weekday}
                      </Text>
                    </View>
                  );
                })}
              </View>

              <View style={styles.daysGrid}>
                {weeks.map((week) => (
                  <View key={toDateKey(week[0])} style={styles.weekRow}>
                    {week.map((date) => {
                      const dateKey = toDateKey(date);
                      return (
                        <CalendarDay
                          currentMonth={visibleMonth.getMonth()}
                          date={date}
                          projectColors={projectColors}
                          key={dateKey}
                          language={language}
                          onSelect={onSelectDate}
                          selected={dateKey === selectedDate}
                          showTaskTitles={showTaskTitles}
                          taskCountLabel={labels.calendar.tasksForDate}
                          tasks={tasksByDate.get(dateKey) ?? []}
                          today={dateKey === today}
                        />
                      );
                    })}
                  </View>
                ))}
              </View>
      </View>

            {selectedTodos.length > 0 ? (
              <View nativeID="calendar-agenda-panel" style={styles.agendaList}>
                <View style={styles.agendaHeader}>
                  <Text style={styles.agendaHeaderTitle}>
                    {agendaDateTitle}
                  </Text>
                  <Text style={styles.agendaHeaderCount}>
                    {labels.calendar.tasksForDate(selectedTodos.length)}
                  </Text>
                </View>
                {selectedTodos.map((todo) => (
                  <CalendarTask
                    childCount={childCountByParent.get(todo.id) ?? 0}
                    color={
                      projectColors.get(todo.projectId ?? '') ??
                      DEFAULT_PROJECT_COLOR
                    }
                    editLabel={labels.editor.title}
                    hovered={hoveredTask === todo.id}
                    key={todo.id}
                    markActive={labels.markActive}
                    markComplete={labels.markComplete}
                    moreActionsLabel={labels.taskMenu.moreActions}
                    onEdit={onEditTask}
                    onHoverIn={setHoveredTask}
                    onHoverOut={() => setHoveredTask(null)}
                    onOpenMenu={onOpenTaskMenu}
                    onToggle={toggleTodo}
                    selected={selectedTaskId === todo.id}
                    showProjectColor={showProjectColor}
                    todo={todo}
                  />
                ))}
              </View>
            ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  workspace: {
    width: '100%',
  },
  calendarCard: {
    backgroundColor: color.surfaceCard,
    borderColor: color.borderSubtle,
    borderRadius: 18,
    borderWidth: 1,
    minWidth: 0,
    overflow: 'hidden',
    width: '100%',
    ...shadow.card,
  },
  weekdayHeader: {
    borderBottomColor: color.borderSubtle,
    borderBottomWidth: 1,
    flexDirection: 'row',
  },
  weekColumn: {
    flex: 1,
    minWidth: 0,
  },
  weekdayCell: {
    alignItems: 'center',
    paddingVertical: 9,
  },
  weekdayText: {
    color: color.textTertiary,
    fontSize: 10,
    fontWeight: '600',
  },
  weekdayTextWeekend: {
    color: color.textQuaternary,
  },
  daysGrid: {
    flexDirection: 'column',
  },
  weekRow: {
    flexDirection: 'row',
  },
  agendaList: {
    marginTop: 10,
  },
  agendaHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  agendaHeaderTitle: {
    color: color.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  agendaHeaderCount: {
    color: color.textTertiary,
    fontSize: 11,
    fontWeight: '500',
  },
});

export default MonthCalendar;
