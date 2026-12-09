import Ionicons from '@expo/vector-icons/Ionicons';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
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

import { DESKTOP_LAYOUT_BREAKPOINT } from '../config/layout';
import { translations } from '../content';
import { useCurrentDateKey } from '../hooks/useCurrentDateKey';
import { buildChildCountByParent } from '../store/todoDomain';
import { useTodoStore } from '../store/todoStore';
import type { Todo } from '../types/todo';
import { addDays, startOfWeek, weekDayKeys } from '../utils/calendarWeek';
import { addMonths, fromDateKey, toDateKey } from '../utils/date';
import CircleNavButton from './calendar/CircleNavButton';
import MonthCalendar from './calendar/MonthCalendar';
import WeekTimeGrid from './calendar/WeekTimeGrid';
import MobileQuickAddButton from './tasks/MobileQuickAddButton';
import type { OpenTaskMenu } from './tasks/useTaskContextMenu';
import { color, shadow } from '../theme';
import PageHeader from './ui/PageHeader';

type CalendarMode = 'month' | 'week';

// The time grid shows the work week by default, like Notion's "5 days", and
// a single day on narrow windows where five columns leave no room for titles.
const DAY_COUNT_OPTIONS = [1, 5, 7] as const;

const Segment = ({
  active,
  label,
  onPress,
}: {
  active: boolean;
  label: string;
  onPress: () => void;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityState={{ selected: active }}
    onPress={onPress}
    style={[styles.segment, active && styles.segmentActive]}
  >
    <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
      {label}
    </Text>
  </Pressable>
);

const CalendarScreen = ({
  onAddTask,
  onEditTask,
  onOpenTaskMenu,
  selectedTaskId,
}: {
  onAddTask: (dateKey: string) => void;
  onEditTask: (id: string) => void;
  onOpenTaskMenu: OpenTaskMenu;
  selectedTaskId: string | null;
}) => {
  const { language, todos, projects, toggleTodo } = useTodoStore(
    useShallow((state) => ({
      language: state.language,
      todos: state.todos,
      projects: state.projects,
      toggleTodo: state.toggleTodo,
    })),
  );
  const labels = translations[language];
  const today = useCurrentDateKey();
  const { width } = useWindowDimensions();
  const [viewportWidth, setViewportWidth] = useState(0);
  const [mode, setMode] = useState<CalendarMode>(() =>
    width >= DESKTOP_LAYOUT_BREAKPOINT ? 'week' : 'month',
  );
  const [dayCount, setDayCount] = useState<1 | 5 | 7>(() =>
    width < 700 ? 1 : 5,
  );
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const now = fromDateKey(today);
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(today);
  const [weekStart, setWeekStart] = useState(() =>
    startOfWeek(fromDateKey(today)),
  );

  const compact = viewportWidth > 0 && viewportWidth < 560;
  const mobileFab = width < DESKTOP_LAYOUT_BREAKPOINT;
  const weekDays = useMemo(
    () => weekDayKeys(weekStart, dayCount),
    [dayCount, weekStart],
  );
  const tasksByDate = useMemo(() => {
    const result = new Map<string, Todo[]>();
    todos.forEach((todo) => {
      const current = result.get(todo.scheduledDate) ?? [];
      current.push(todo);
      result.set(todo.scheduledDate, current);
    });
    return result;
  }, [todos]);
  const projectColors = useMemo(
    () => new Map(projects.map((project) => [project.id, project.color])),
    [projects],
  );
  const childCountByParent = useMemo(
    () => buildChildCountByParent(todos),
    [todos],
  );

  const now = fromDateKey(today);
  const isAtToday =
    mode === 'week'
      ? toDateKey(weekStart) ===
        toDateKey(dayCount === 1 ? now : startOfWeek(now))
      : selectedDate === today &&
        `${visibleMonth.getFullYear()}-${visibleMonth.getMonth()}` ===
          `${now.getFullYear()}-${now.getMonth()}`;

  const changeMonth = (amount: number) => {
    const nextMonth = addMonths(visibleMonth, amount);
    setVisibleMonth(nextMonth);
    setSelectedDate(toDateKey(nextMonth));
  };

  const changeWeek = (amount: number) => {
    const next = addDays(weekStart, amount * (dayCount === 1 ? 1 : 7));
    setWeekStart(next);
    setVisibleMonth(new Date(next.getFullYear(), next.getMonth(), 1));
    setSelectedDate(toDateKey(next));
  };

  const goToday = () => {
    setVisibleMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(today);
    setWeekStart(startOfWeek(now));
  };

  // One day follows the selected date; 5 and 7 days snap back to the week.
  const changeDayCount = (count: 1 | 5 | 7) => {
    setDayCount(count);
    const anchor = fromDateKey(selectedDate);
    setWeekStart(count === 1 ? anchor : startOfWeek(anchor));
  };

  const switchMode = (next: CalendarMode) => {
    if (next === mode) {
      return;
    }
    if (next === 'week') {
      const date = fromDateKey(selectedDate);
      setWeekStart(dayCount === 1 ? date : startOfWeek(date));
    } else {
      const date = fromDateKey(selectedDate);
      setVisibleMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    }
    setMode(next);
  };

  const selectDate = (date: Date) => {
    setSelectedDate(toDateKey(date));
    if (
      date.getFullYear() !== visibleMonth.getFullYear() ||
      date.getMonth() !== visibleMonth.getMonth()
    ) {
      setVisibleMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    }
  };

  const selectedDateLabel = fromDateKey(selectedDate).toLocaleDateString(
    language === 'zh' ? 'zh-CN' : 'en-US',
    { month: 'long', day: 'numeric', weekday: 'long' },
  );

  const displayMonth = mode === 'week' ? weekStart : visibleMonth;
  const monthLabel = displayMonth.toLocaleDateString(
    language === 'zh' ? 'zh-CN' : 'en-US',
    { month: language === 'zh' ? 'numeric' : 'long' },
  );

  const header = (
    <View style={[styles.header, compact && styles.headerCompact]}>
      <View style={styles.monthTitleGroup}>
        <Text style={styles.monthTitleBig}>{monthLabel}</Text>
        <Text style={styles.monthYear}>{displayMonth.getFullYear()}</Text>
      </View>
      <View style={styles.headerControls}>
        <View style={styles.segments}>
          <Segment
            active={mode === 'month'}
            label={labels.calendar.monthView}
            onPress={() => switchMode('month')}
          />
          <Segment
            active={mode === 'week'}
            label={labels.calendar.weekView}
            onPress={() => switchMode('week')}
          />
        </View>
        {mode === 'week' ? (
          <View style={styles.segments}>
            {DAY_COUNT_OPTIONS.map((count) => (
              <Segment
                active={dayCount === count}
                key={count}
                label={labels.calendar.daysInView(count)}
                onPress={() => changeDayCount(count)}
              />
            ))}
          </View>
        ) : null}
        {!isAtToday ? (
          <Pressable
            accessibilityRole="button"
            onPress={goToday}
            style={({ pressed }) => [
              styles.todayPill,
              pressed && styles.todayPillPressed,
            ]}
          >
            <Text style={styles.todayPillText}>{labels.calendar.today}</Text>
          </Pressable>
        ) : null}
        <CircleNavButton
          icon="chevron-back"
          label={
            mode === 'week'
              ? labels.calendar.previousWeek
              : labels.calendar.previousMonth
          }
          onPress={() => (mode === 'week' ? changeWeek(-1) : changeMonth(-1))}
        />
        <View style={styles.controlGap} />
        <CircleNavButton
          icon="chevron-forward"
          label={
            mode === 'week'
              ? labels.calendar.nextWeek
              : labels.calendar.nextMonth
          }
          onPress={() => (mode === 'week' ? changeWeek(1) : changeMonth(1))}
        />
      </View>
    </View>
  );

  const addButton = mobileFab ? (
    <MobileQuickAddButton
      insideContentPane
      label={`${labels.addTask}: ${selectedDateLabel}`}
      onPress={() => onAddTask(selectedDate)}
    />
  ) : (
    <Pressable
      accessibilityLabel={`${labels.addTask}: ${selectedDateLabel}`}
      accessibilityRole="button"
      onPress={() => onAddTask(selectedDate)}
      style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
    >
      <Ionicons color={color.textOnAccent} name="add" size={28} />
    </Pressable>
  );

  return (
    <View style={styles.screen}>
      <ExpoStatusBar style="dark" />
      <SafeAreaView style={styles.safeArea}>
        {mode === 'week' ? (
          <View
            onLayout={(event) => {
              const nextWidth = Math.round(event.nativeEvent.layout.width);
              if (nextWidth !== viewportWidth) {
                setViewportWidth(nextWidth);
              }
            }}
            style={[styles.weekLayout, mobileFab && styles.weekLayoutNarrow]}
          >
            <PageHeader
              compact={compact}
              style={{ paddingBottom: 6, paddingTop: compact ? 4 : 14 }}
              title={labels.navigation.calendar}
            />
            {header}
            <View style={styles.gridWrap}>
              <WeekTimeGrid
                addTaskLabel={labels.addTask}
                days={weekDays}
                labels={labels.calendar}
                language={language}
                onAddTask={onAddTask}
                onOpenTask={onEditTask}
                projects={projects}
                selectedTaskId={selectedTaskId}
                tasks={todos}
                today={today}
              />
            </View>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={[
              styles.content,
              mobileFab && styles.contentNarrow,
              compact && styles.contentCompact,
            ]}
            keyboardShouldPersistTaps="handled"
            onLayout={(event) => {
              const nextWidth = Math.round(event.nativeEvent.layout.width);
              if (nextWidth !== viewportWidth) {
                setViewportWidth(nextWidth);
              }
            }}
            showsVerticalScrollIndicator={false}
            style={styles.scroll}
          >
            <PageHeader
              compact={compact}
              style={{ paddingBottom: 16, paddingTop: compact ? 4 : 14 }}
              title={labels.navigation.calendar}
            />
            {header}
            <MonthCalendar
              childCountByParent={childCountByParent}
              language={language}
              onEditTask={onEditTask}
              onOpenTaskMenu={onOpenTaskMenu}
              onSelectDate={selectDate}
              projectColors={projectColors}
              selectedDate={selectedDate}
              selectedTaskId={selectedTaskId}
              showProjectColor={!mobileFab}
              tasksByDate={tasksByDate}
              today={today}
              toggleTodo={toggleTodo}
              viewportWidth={viewportWidth}
              visibleMonth={visibleMonth}
            />
          </ScrollView>
        )}
        {addButton}
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    backgroundColor: color.surfaceSunken,
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scroll: {
    alignSelf: 'center',
    maxWidth: 1000,
    width: '100%',
  },
  weekLayout: {
    alignSelf: 'center',
    flex: 1,
    maxWidth: 1100,
    paddingBottom: 16,
    paddingHorizontal: 20,
    paddingTop: 16,
    width: '100%',
  },
  weekLayoutNarrow: {
    paddingTop: 70,
  },
  gridWrap: {
    flex: 1,
    minHeight: 0,
  },
  content: {
    paddingBottom: 96,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  contentNarrow: {
    paddingTop: 70,
  },
  contentCompact: {
    paddingBottom: 96,
    paddingHorizontal: 16,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 12,
    paddingHorizontal: 4,
  },
  headerCompact: {
    alignItems: 'flex-start',
    flexDirection: 'column',
    gap: 8,
  },
  monthTitleGroup: {
    alignItems: 'baseline',
    flexDirection: 'row',
  },
  monthTitleBig: {
    color: color.textPrimary,
    fontSize: 23,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  monthYear: {
    color: color.textQuaternary,
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 8,
  },
  headerControls: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  segments: {
    backgroundColor: color.surfaceSunken,
    borderRadius: 9,
    flexDirection: 'row',
    padding: 2,
  },
  segment: {
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  segmentActive: {
    backgroundColor: color.surfaceSolid,
    ...shadow.card,
  },
  segmentText: {
    color: color.textTertiary,
    fontSize: 11,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: color.textPrimary,
  },
  todayPill: {
    backgroundColor: color.accentSoft,
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  todayPillPressed: {
    backgroundColor: color.accentSoftHover,
  },
  todayPillText: {
    color: color.accentText,
    fontSize: 11,
    fontWeight: '600',
  },
  controlGap: {
    width: 4,
  },
  fab: {
    alignItems: 'center',
    backgroundColor: color.accent,
    borderRadius: 28,
    bottom: 24,
    height: 56,
    justifyContent: 'center',
    position: 'absolute',
    right: 24,
    ...shadow.accent,
    width: 56,
    zIndex: 60,
  },
  fabPressed: {
    backgroundColor: color.accentHover,
    transform: [{ scale: 0.94 }],
  },
});

export default CalendarScreen;
