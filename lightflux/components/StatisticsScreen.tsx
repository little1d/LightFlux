import Ionicons from '@expo/vector-icons/Ionicons';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';

import { useCurrentDateKey } from '../hooks/useCurrentDateKey';
import { DESKTOP_LAYOUT_BREAKPOINT } from '../config/layout';
import { translations } from '../content';
import { useTodoStore } from '../store/todoStore';
import { fromDateKey } from '../utils/date';
import {
  StatisticsRange,
  buildTaskAnalytics,
} from '../utils/taskAnalytics';
import {
  PressureChart,
  TrendChart,
  WeekdayChart,
} from './statistics/StatisticsCharts';
import { formatStatisticsPeriod } from './statistics/formatters';
import StatisticsInsights from './statistics/StatisticsInsights';
import {
  MetricCard,
  SectionHeader,
} from './statistics/StatisticsPrimitives';
import styles from './statistics/styles';
import { color } from '../theme';
import Button from './ui/Button';

const RANGES: StatisticsRange[] = ['7d', '30d', '90d', 'year'];

const StatisticsScreen = ({
  onBack,
  onOpenProjects,
}: {
  onBack: () => void;
  onOpenProjects: () => void;
}) => {
  const {
    allTodos,
    projects,
    taskEvents,
    analyticsStartedAt,
    language,
  } = useTodoStore(
    useShallow((state) => ({
      allTodos: state.allTodos,
      projects: state.projects,
      taskEvents: state.taskEvents,
      analyticsStartedAt: state.analyticsStartedAt,
      language: state.language,
    })),
  );
  const [range, setRange] = useState<StatisticsRange>('30d');
  const dateKey = useCurrentDateKey();
  const { width } = useWindowDimensions();
  const compact = width < 520;
  const usesDesktopLayout = width >= DESKTOP_LAYOUT_BREAKPOINT;
  const labels = translations[language].statistics;
  const metricWidth = (width >= 1040 ? '25%' : '50%') as
    | '25%'
    | '50%';
  const analytics = useMemo(
    () =>
      buildTaskAnalytics({
        todos: allTodos,
        projects,
        taskEvents,
        analyticsStartedAt,
        range,
        now: fromDateKey(dateKey),
      }),
    [
      allTodos,
      analyticsStartedAt,
      dateKey,
      projects,
      language,
      range,
      taskEvents,
    ],
  );
  const rateValue =
    analytics.completionRate === null
      ? '–'
      : `${analytics.completionRate}%`;
  const pendingValue = `${
    analytics.pendingDelta > 0 ? '+' : ''
  }${analytics.pendingDelta}`;
  const rateDetail =
    analytics.completionRateDelta === null
      ? labels.rateNoComparison
      : labels.rateDelta(analytics.completionRateDelta);
  // The chart grows with the window but stays between readable and compact.
  const chartHeight = Math.max(150, Math.min(230, Math.round(width * 0.2)));
  const topPressure = [...analytics.pressure].sort(
    (left, right) => right.pending - left.pending,
  )[0];
  const summary = [
    labels.summaryCompleted(analytics.completedCount),
    analytics.currentOverdue > 0
      ? labels.summaryOverdue(analytics.currentOverdue)
      : labels.summaryOnTrack,
    topPressure && topPressure.pending > 0
      ? labels.summaryPressure(topPressure.name, topPressure.pending)
      : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const lowData = analytics.completedCount < 3 && analytics.createdCount < 3;
  const overdueActive = analytics.currentOverdue > 0;

  return (
    <View style={styles.screen}>
      <ExpoStatusBar style="dark" />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            compact && styles.contentCompact,
          ]}
          showsVerticalScrollIndicator={false}
          style={styles.scroll}
        >
          <View style={[styles.header, compact && styles.headerCompact]}>
            {usesDesktopLayout ? null : (
              <Pressable
                accessibilityLabel={labels.back}
                accessibilityRole="button"
                onPress={onBack}
                style={({ pressed }) => [
                  styles.backButton,
                  pressed && styles.backButtonPressed,
                ]}
              >
                <Ionicons color={color.textSecondary} name="chevron-back" size={20} />
              </Pressable>
            )}
            <View style={styles.headerText}>
              {labels.eyebrow ? (
                <Text style={[styles.eyebrow, compact && styles.eyebrowCompact]}>{labels.eyebrow}</Text>
              ) : null}
              <Text style={[styles.title, compact && styles.titleCompact]}>{labels.title}</Text>
              {!compact ? (
                <Text style={styles.subtitle}>{labels.subtitle}</Text>
              ) : null}
            </View>
          </View>

          <View style={styles.rangeSelector}>
            {RANGES.map((item) => {
              const selected = item === range;
              return (
                <Pressable
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  key={item}
                  onPress={() => setRange(item)}
                  style={({ pressed }) => [
                    styles.rangeButton,
                    selected && styles.rangeButtonSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.rangeText,
                      selected && styles.rangeTextSelected,
                    ]}
                  >
                    {labels.ranges[item]}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.periodRow}>
            <Text style={styles.periodText}>
              {formatStatisticsPeriod(analytics, language)}
            </Text>
            {analytics.estimated ? (
              <View style={styles.estimatedPill}>
                <Text style={styles.estimatedText}>
                  {labels.estimated}
                </Text>
              </View>
            ) : null}
          </View>

          <Text style={styles.summary}>{summary}</Text>

          <View style={styles.metricGrid}>
            <MetricCard
              accent={color.accentText}
              detail={labels.completedDetail(analytics.completedCount)}
              label={labels.completedTasks}
              value={`${analytics.completedCount}`}
              valueColor={color.textPrimary}
              width={metricWidth}
            />
            <MetricCard
              accent={color.successText}
              detail={rateDetail}
              label={labels.completionRate}
              value={rateValue}
              valueColor={color.textPrimary}
              width={metricWidth}
            />
            <MetricCard
              accent={color.borderStrong}
              detail={labels.pendingDetail(
                analytics.createdCount,
                analytics.completedCount,
              )}
              label={labels.pendingChange}
              value={pendingValue}
              valueColor={color.textPrimary}
              width={metricWidth}
            />
            <MetricCard
              accent={overdueActive ? color.dangerText : color.borderStrong}
              detail={labels.overdueDetail(
                analytics.highPriorityOverdue,
              )}
              label={labels.currentOverdue}
              value={`${analytics.currentOverdue}`}
              valueColor={overdueActive ? color.dangerText : color.textPrimary}
              width={metricWidth}
            />
          </View>

          <View style={styles.card}>
            <View style={styles.trendHeader}>
              <SectionHeader
                description={labels.trendDescription}
                title={labels.trendTitle}
              />
              <View style={styles.legend}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, styles.legendPlanned]} />
                  <Text style={styles.legendText}>{labels.planned}</Text>
                </View>
                <View style={styles.legendItem}>
                  <View
                    style={[styles.legendDot, styles.legendCompleted]}
                  />
                  <Text style={styles.legendText}>{labels.completed}</Text>
                </View>
              </View>
            </View>
            <TrendChart
              analytics={analytics}
              height={chartHeight}
              labels={labels}
              language={language}
              range={range}
            />
          </View>

          {lowData ? (
            <View style={styles.lowDataCard}>
              <View style={styles.lowDataIcon}>
                <Ionicons
                  color={color.accentText}
                  name="sparkles-outline"
                  size={16}
                />
              </View>
              <View style={styles.lowDataBody}>
                <Text style={styles.lowDataTitle}>{labels.lowDataTitle}</Text>
                <Text style={styles.lowDataText}>{labels.lowDataBody}</Text>
              </View>
              <Button
                label={labels.lowDataAction}
                onPress={onOpenProjects}
                size="small"
                variant="secondary"
              />
            </View>
          ) : null}

          <StatisticsInsights
            analytics={analytics}
            labels={labels}
            language={language}
            onOpenProjects={onOpenProjects}
          />

          <View
            style={[
              styles.lowerGrid,
              width < 900 && styles.lowerGridCompact,
            ]}
          >
            <View style={styles.lowerCell}>
              <PressureChart analytics={analytics} labels={labels} />
            </View>
            <View style={styles.lowerCell}>
              <WeekdayChart analytics={analytics} labels={labels} />
            </View>
          </View>

          {!compact ? (
            <View style={styles.definition}>
              <View style={styles.definitionIcon}>
                <Ionicons
                  color={color.accentText}
                  name="information"
                  size={14}
                />
              </View>
              <Text style={styles.definitionText}>
                {labels.definition}
                {analytics.estimated
                  ? ` ${labels.estimatedDefinition}`
                  : ''}
              </Text>
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};


export default StatisticsScreen;
