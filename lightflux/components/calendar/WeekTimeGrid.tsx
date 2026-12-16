import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { Translation } from '../../content/types';
import { useNativeTooltip } from '../../hooks/useNativeTooltip';
import { color } from '../../theme';
import type { Language, Project, Todo } from '../../types/todo';
import {
  DEFAULT_DURATION_MINUTES,
  formatHourLabel,
  layoutTimedSpans,
  MINUTES_PER_DAY,
  minutesFromTaskTime,
} from '../../utils/calendarWeek';
import { fromDateKey } from '../../utils/date';
import { timeFromMinutes } from '../../utils/taskTime';
import { useSlotSelection } from './useSlotSelection';

const HOUR_HEIGHT = 52;
const GUTTER_WIDTH = 56;
const MIN_BLOCK_HEIGHT = 24;
const GRID_HEIGHT = (MINUTES_PER_DAY / 60) * HOUR_HEIGHT;
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

/** Project colors are user data (6-digit hex); tint them for block fills. */
const tint = (hex: string, alpha: number): string => {
  const value = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${value}`;
};

const currentMinutes = (): number => {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
};

type Percent = `${number}%`;

/**
 * A timed task on the grid. Titles clamp to two lines; the full title and time
 * show on hover through the native tooltip and are read by screen readers.
 */
const EventBlock = ({
  height,
  left,
  onPress,
  projectColor,
  selected,
  timeLabel,
  todo,
  top,
  width,
}: {
  height: number;
  left: Percent;
  onPress: () => void;
  projectColor: string;
  selected: boolean;
  timeLabel: string;
  todo: Todo;
  top: number;
  width: Percent;
}) => {
  const tooltipRef = useNativeTooltip<View>(`${todo.title}\n${timeLabel}`);
  return (
    <Pressable
      {...({ dataSet: { lfEventBlock: '' } } as object)}
      accessibilityLabel={`${todo.title}, ${timeLabel}`}
      accessibilityRole="button"
      onPress={onPress}
      ref={tooltipRef}
      style={[styles.blockSlot, { height, left, top, width }]}
    >
      <View
        style={[
          styles.block,
          { backgroundColor: tint(projectColor, 0.15) },
          selected && styles.blockSelected,
          todo.completed && styles.taskCompleted,
        ]}
      >
        <View style={[styles.blockBar, { backgroundColor: projectColor }]} />
        <View style={styles.blockBody}>
          {/* A one-hour block fits one title line plus the time; longer
              blocks get two. The tooltip carries the full title either way. */}
          <Text
            numberOfLines={height >= 2 * HOUR_HEIGHT - 4 ? 3 : height >= 60 ? 2 : 1}
            style={styles.blockTitle}
          >
            {todo.title}
          </Text>
          <Text numberOfLines={1} style={styles.blockTime}>
            {timeLabel}
          </Text>
        </View>
      </View>
    </Pressable>
  );
};

/** An all-day task: one line, full title on hover. */
const AllDayPill = ({
  onPress,
  projectColor,
  todo,
}: {
  onPress: () => void;
  projectColor: string;
  todo: Todo;
}) => {
  const tooltipRef = useNativeTooltip<View>(todo.title);
  return (
    <Pressable
      accessibilityLabel={todo.title}
      accessibilityRole="button"
      onPress={onPress}
      ref={tooltipRef}
      style={[
        styles.allDayPill,
        { backgroundColor: tint(projectColor, 0.16) },
        todo.completed && styles.taskCompleted,
      ]}
    >
      <View style={[styles.allDayBar, { backgroundColor: projectColor }]} />
      <Text numberOfLines={1} style={styles.allDayText}>
        {todo.title}
      </Text>
    </Pressable>
  );
};

/**
 * One day of the grid. Selecting a range here is the point of the time axis:
 * press at 14:00 and release at 15:30 to add a task for that span.
 */
const DayColumn = ({
  addTaskLabel,
  dateKey,
  language,
  nowMinutes,
  onAddTask,
  onOpenTask,
  placements,
  projectColors,
  selectedTaskId,
  timed,
  today,
}: {
  addTaskLabel: string;
  dateKey: string;
  language: Language;
  nowMinutes: number;
  onAddTask: (dateKey: string, startTime?: string, endTime?: string) => void;
  onOpenTask: (id: string) => void;
  placements: Map<string, { lane: number; lanes: number }>;
  projectColors: Map<string, string>;
  selectedTaskId: string | null;
  timed: Todo[];
  today: string;
}) => {
  const slot = useSlotSelection({
    dateKey,
    hourHeight: HOUR_HEIGHT,
    onSelect: (key, start, end) =>
      onAddTask(key, timeFromMinutes(start), timeFromMinutes(end)),
  });

  return (
    <View
      {...({
        dataSet: { lfDayColumn: dateKey },
        onPointerDown: slot.bind.onPointerDown,
      } as object)}
      style={styles.dayColumn}
    >
      {HOURS.map((hour) => (
        <View
          key={hour}
          style={[
            styles.hourCell,
            { top: hour * HOUR_HEIGHT, height: HOUR_HEIGHT },
          ]}
        >
          <View style={styles.halfHourLine} />
        </View>
      ))}

      {slot.selection ? (
        <View
          pointerEvents="none"
          style={[
            styles.selection,
            {
              top: (slot.selection.start / 60) * HOUR_HEIGHT,
              height:
                ((slot.selection.end - slot.selection.start) / 60) *
                  HOUR_HEIGHT -
                2,
            },
          ]}
        >
          <Text style={styles.selectionText}>
            {timeFromMinutes(slot.selection.start)}–
            {timeFromMinutes(slot.selection.end)}
          </Text>
        </View>
      ) : null}

      {timed.map((todo) => {
        const start = minutesFromTaskTime(todo.scheduledTime) ?? 0;
        const end =
          minutesFromTaskTime(todo.scheduledEndTime) ??
          start + DEFAULT_DURATION_MINUTES;
        const placement = placements.get(todo.id) ?? { lane: 0, lanes: 1 };
        const width = 100 / placement.lanes;
        const projectColor =
          projectColors.get(todo.projectId) ?? color.accent;
        const height = Math.max(
          MIN_BLOCK_HEIGHT,
          ((end - start) / 60) * HOUR_HEIGHT - 2,
        );
        const timeLabel = todo.scheduledEndTime
          ? `${todo.scheduledTime}–${todo.scheduledEndTime}`
          : todo.scheduledTime ?? '';
        return (
          <EventBlock
            height={height}
            key={todo.id}
            left={`${placement.lane * width}%`}
            onPress={() => onOpenTask(todo.id)}
            projectColor={projectColor}
            selected={selectedTaskId === todo.id}
            timeLabel={timeLabel}
            todo={todo}
            top={(start / 60) * HOUR_HEIGHT}
            width={`${width}%`}
          />
        );
      })}

      {dateKey === today ? (
        <View
          pointerEvents="none"
          style={[styles.nowLine, { top: (nowMinutes / 60) * HOUR_HEIGHT }]}
        >
          <View style={styles.nowDot} />
          <View style={styles.nowBar} />
        </View>
      ) : null}
    </View>
  );
};

const WeekTimeGrid = ({
  addTaskLabel,
  days,
  labels,
  language,
  onAddTask,
  onOpenTask,
  projects,
  selectedTaskId,
  tasks,
  today,
}: {
  addTaskLabel: string;
  days: string[];
  labels: Translation['calendar'];
  language: Language;
  onAddTask: (
    dateKey: string,
    startTime?: string,
    endTime?: string,
  ) => void;
  onOpenTask: (id: string) => void;
  projects: Project[];
  selectedTaskId: string | null;
  tasks: Todo[];
  today: string;
}) => {
  const scrollRef = useRef<ScrollView>(null);
  const scrolledToStart = useRef(false);
  const [nowMinutes, setNowMinutes] = useState(currentMinutes);

  useEffect(() => {
    const timer = setInterval(() => setNowMinutes(currentMinutes()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const locale = language === 'zh' ? 'zh-CN' : 'en-US';
  const projectColors = useMemo(
    () => new Map(projects.map((project) => [project.id, project.color])),
    [projects],
  );
  const tasksByDate = useMemo(() => {
    const result = new Map<string, Todo[]>();
    tasks.forEach((todo) => {
      const bucket = result.get(todo.scheduledDate);
      if (bucket) {
        bucket.push(todo);
      } else {
        result.set(todo.scheduledDate, [todo]);
      }
    });
    return result;
  }, [tasks]);

  // Start the day at the current time when today is visible, otherwise at
  // 08:00, so the grid does not open on an empty midnight. The offset can only
  // be applied once the scroll content is measured, so retry across the first
  // frames rather than trusting a single layout callback.
  const startScroll = () => {
    if (scrolledToStart.current) {
      return;
    }
    scrolledToStart.current = true;
    const target = days.includes(today) ? currentMinutes() : 8 * 60;
    const offset = Math.max(0, (target / 60) * HOUR_HEIGHT - HOUR_HEIGHT);
    const apply = () =>
      scrollRef.current?.scrollTo({ y: offset, animated: false });
    apply();
    requestAnimationFrame(apply);
    setTimeout(apply, 80);
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.gutter} />
        {days.map((dateKey) => {
          const date = fromDateKey(dateKey);
          const isToday = dateKey === today;
          return (
            <View key={dateKey} style={styles.dayHeader}>
              <Text style={[styles.weekday, isToday && styles.weekdayToday]}>
                {date.toLocaleDateString(locale, { weekday: 'short' })}
              </Text>
              <View
                style={[styles.dayNumberPill, isToday && styles.dayNumberToday]}
              >
                <Text
                  style={[
                    styles.dayNumber,
                    isToday && styles.dayNumberTodayText,
                  ]}
                >
                  {date.getDate()}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.allDayRow}>
        <View style={styles.gutter}>
          <Text style={styles.allDayLabel}>{labels.allDay}</Text>
        </View>
        {days.map((dateKey) => {
          const allDayTasks = (tasksByDate.get(dateKey) ?? []).filter(
            (todo) => todo.scheduledTime === null,
          );
          return (
            <View key={dateKey} style={styles.allDayColumn}>
              {allDayTasks.map((todo) => (
                <AllDayPill
                  key={todo.id}
                  onPress={() => onOpenTask(todo.id)}
                  projectColor={
                    projectColors.get(todo.projectId) ?? color.accent
                  }
                  todo={todo}
                />
              ))}
            </View>
          );
        })}
      </View>

      <ScrollView
        ref={scrollRef}
        onContentSizeChange={startScroll}
        onLayout={startScroll}
        showsVerticalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.gridRow}>
          <View style={styles.gutter}>
            {HOURS.map((hour) => (
              <Text
                key={hour}
                style={[styles.hourLabel, { top: hour * HOUR_HEIGHT - 6 }]}
              >
                {formatHourLabel(hour, language)}
              </Text>
            ))}
          </View>

          {days.map((dateKey) => {
            const dayTasks = tasksByDate.get(dateKey) ?? [];
            const timed = dayTasks.filter(
              (todo) => todo.scheduledTime !== null,
            );
            const placements = layoutTimedSpans(
              timed.map((todo) => {
                const start =
                  minutesFromTaskTime(todo.scheduledTime) ?? 0;
                const end =
                  minutesFromTaskTime(todo.scheduledEndTime) ??
                  start + DEFAULT_DURATION_MINUTES;
                return { id: todo.id, start, end };
              }),
            );
            return (
              <DayColumn
                addTaskLabel={addTaskLabel}
                dateKey={dateKey}
                key={dateKey}
                language={language}
                nowMinutes={nowMinutes}
                onAddTask={onAddTask}
                onOpenTask={onOpenTask}
                placements={placements}
                projectColors={projectColors}
                selectedTaskId={selectedTaskId}
                timed={timed}
                today={today}
              />
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: color.surfaceCard,
    borderColor: color.borderSubtle,
    borderRadius: 18,
    borderWidth: 1,
    flex: 1,
    overflow: 'hidden',
  },
  headerRow: {
    borderBottomColor: color.borderSubtle,
    borderBottomWidth: 1,
    flexDirection: 'row',
    paddingTop: 10,
  },
  gutter: {
    borderRightColor: color.borderSubtle,
    borderRightWidth: 1,
    position: 'relative',
    width: GUTTER_WIDTH,
  },
  dayHeader: {
    alignItems: 'center',
    flex: 1,
    gap: 4,
    minWidth: 0,
    paddingBottom: 8,
  },
  weekday: {
    color: color.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  weekdayToday: {
    color: color.accentText,
  },
  dayNumberPill: {
    alignItems: 'center',
    borderRadius: 12,
    height: 24,
    justifyContent: 'center',
    minWidth: 24,
    paddingHorizontal: 4,
  },
  dayNumberToday: {
    backgroundColor: color.accent,
  },
  dayNumber: {
    color: color.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  dayNumberTodayText: {
    color: color.textOnAccent,
  },
  allDayRow: {
    borderBottomColor: color.borderSubtle,
    borderBottomWidth: 1,
    flexDirection: 'row',
    minHeight: 34,
  },
  allDayLabel: {
    color: color.textTertiary,
    fontSize: 11,
    fontWeight: '500',
    left: 0,
    paddingTop: 9,
    position: 'absolute',
    right: 8,
    textAlign: 'right',
  },
  allDayColumn: {
    borderLeftColor: color.borderSubtle,
    borderLeftWidth: 1,
    flex: 1,
    gap: 2,
    minWidth: 0,
    padding: 3,
  },
  allDayPill: {
    alignItems: 'center',
    borderRadius: 5,
    flexDirection: 'row',
    height: 22,
    overflow: 'hidden',
    paddingRight: 5,
  },
  allDayBar: {
    borderRadius: 2,
    height: 14,
    marginLeft: 2,
    marginRight: 5,
    width: 3,
  },
  allDayText: {
    color: color.textPrimary,
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    height: GRID_HEIGHT,
  },
  gridRow: {
    flexDirection: 'row',
    height: GRID_HEIGHT,
  },
  // The time axis is read constantly; tertiary at 11px clears 4.5:1 where the
  // old quaternary 10px did not.
  hourLabel: {
    color: color.textTertiary,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    position: 'absolute',
    right: 8,
    textAlign: 'right',
  },
  dayColumn: {
    borderLeftColor: color.borderSubtle,
    borderLeftWidth: 1,
    flex: 1,
    height: GRID_HEIGHT,
    minWidth: 0,
    position: 'relative',
  },
  hourCell: {
    borderTopColor: color.borderSubtle,
    borderTopWidth: 1,
    left: 0,
    position: 'absolute',
    right: 0,
  },
  halfHourLine: {
    borderTopColor: color.borderSubtle,
    borderTopWidth: StyleSheet.hairlineWidth,
    left: 0,
    opacity: 0.6,
    position: 'absolute',
    right: 0,
    top: HOUR_HEIGHT / 2,
  },
  selection: {
    backgroundColor: color.accentSoft,
    borderColor: color.accentBorder,
    borderRadius: 6,
    borderWidth: 1,
    left: 2,
    paddingHorizontal: 3,
    paddingTop: 2,
    position: 'absolute',
    right: 2,
    zIndex: 1,
  },
  selectionText: {
    color: color.accentText,
    fontSize: 10,
    fontWeight: '600',
  },
  blockSlot: {
    paddingBottom: 2,
    paddingRight: 2,
    position: 'absolute',
    zIndex: 2,
  },
  block: {
    borderColor: 'transparent',
    borderRadius: 6,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  blockSelected: {
    borderColor: color.accentBorder,
  },
  blockBar: {
    borderRadius: 2,
    marginLeft: 2,
    marginVertical: 2,
    width: 3,
  },
  blockBody: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  blockTitle: {
    color: color.textPrimary,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  blockTime: {
    color: color.textSecondary,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    lineHeight: 14,
  },
  taskCompleted: {
    opacity: 0.55,
  },
  nowLine: {
    alignItems: 'center',
    flexDirection: 'row',
    left: -3,
    position: 'absolute',
    right: 0,
    zIndex: 3,
  },
  nowDot: {
    backgroundColor: color.danger,
    borderRadius: 3,
    height: 6,
    width: 6,
  },
  nowBar: {
    backgroundColor: color.danger,
    flex: 1,
    height: 2,
  },
});

export default WeekTimeGrid;
