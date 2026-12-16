import { Text, View } from 'react-native';

import { Translation } from '../../content';
import {
  ProjectPressure,
  StatisticsRange,
  TaskAnalytics,
  WeekdayRate,
} from '../../utils/taskAnalytics';
import { formatTrendBucket } from './formatters';
import { SectionHeader } from './StatisticsPrimitives';
import styles from './styles';

/** Space reserved above the tallest bar for its value label. */
const VALUE_LABEL_SPACE = 16;

export const TrendChart = ({
  analytics,
  height,
  labels,
  language,
  range,
}: {
  analytics: TaskAnalytics;
  /** Plot height in points; the screen derives it from the available width. */
  height: number;
  labels: Translation['statistics'];
  language: 'zh' | 'en';
  range: StatisticsRange;
}) => {
  const maximum = Math.max(
    1,
    ...analytics.trend.flatMap((bucket) => [
      bucket.planned,
      bucket.completed,
    ]),
  );
  // Four equal steps, so the labels are whole, evenly spaced numbers
  // (0 / 2 / 4 / 6 / 8) instead of rounded fractions of the maximum.
  const step = Math.max(1, Math.ceil(maximum / 4));
  const chartMaximum = step * 4;
  const labelSpace = 32;
  const plotHeight = Math.max(90, height - labelSpace - VALUE_LABEL_SPACE);
  const ticks = [4, 3, 2, 1, 0].map((index) => index * step);
  // With few buckets, label each bar directly; dense ranges keep the axis only.
  const labelBars = analytics.trend.length <= 14;

  return (
    <View
      accessibilityLabel={labels.trendTitle}
      style={[styles.chart, { height }]}
    >
      {ticks.map((tick) => (
        <View
          key={tick}
          style={[
            styles.chartGridLine,
            tick === 0 && styles.chartBaseline,
            { bottom: labelSpace + (tick / chartMaximum) * plotHeight },
          ]}
        >
          <Text style={styles.chartGridLabel}>{tick}</Text>
        </View>
      ))}
      <View style={styles.chartBuckets}>
        {analytics.trend.map((bucket) => {
          const barHeight = (value: number) =>
            value === 0 ? 2 : Math.max(6, (value / chartMaximum) * plotHeight);
          const bar = (value: number, kind: 'planned' | 'completed') => (
            <View style={styles.barStack}>
              {labelBars && value > 0 ? (
                <Text
                  style={[
                    styles.barValue,
                    kind === 'completed' && styles.barValueStrong,
                  ]}
                >
                  {value}
                </Text>
              ) : null}
              <View
                style={[
                  kind === 'planned' ? styles.plannedBar : styles.completedBar,
                  { height: barHeight(value) },
                  value === 0 && styles.barEmpty,
                ]}
              />
            </View>
          );
          return (
            <View
              key={`${bucket.start.getTime()}-${bucket.end.getTime()}`}
              style={styles.chartBucket}
            >
              <View
                style={[
                  styles.chartBars,
                  { height: plotHeight + VALUE_LABEL_SPACE },
                ]}
              >
                {bar(bucket.planned, 'planned')}
                {bar(bucket.completed, 'completed')}
              </View>
              <Text numberOfLines={1} style={styles.chartBucketLabel}>
                {formatTrendBucket(bucket, language, range)}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const PressureRow = ({
  maximum,
  row,
}: {
  maximum: number;
  row: ProjectPressure;
}) => {
  const total = row.completed + row.pending;
  const scaledWidth = `${Math.max(8, (total / maximum) * 100)}%` as const;
  const completedWidth = `${
    total === 0 ? 0 : (row.completed / total) * 100
  }%` as const;

  return (
    <View style={styles.pressureRow}>
      <Text numberOfLines={1} style={styles.pressureName}>
        {row.name}
      </Text>
      <View style={styles.pressureTrack}>
        <View style={[styles.pressureScale, { width: scaledWidth }]}>
          <View
            style={[styles.pressureCompleted, { width: completedWidth }]}
          />
        </View>
      </View>
      <Text style={styles.pressureValue}>
        {row.completed} / {row.pending}
      </Text>
    </View>
  );
};

export const PressureChart = ({
  analytics,
  labels,
}: {
  analytics: TaskAnalytics;
  labels: Translation['statistics'];
}) => {
  const maximum = Math.max(
    1,
    ...analytics.pressure.map((row) => row.completed + row.pending),
  );

  return (
    <View style={styles.card}>
      <View style={styles.trendHeader}>
        <SectionHeader
          description={labels.pressureDescription}
          title={labels.pressureTitle}
        />
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, styles.legendCompleted]} />
            <Text style={styles.legendText}>{labels.completed}</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, styles.legendPending]} />
            <Text style={styles.legendText}>{labels.pending}</Text>
          </View>
        </View>
      </View>
      {analytics.pressure.length > 0 ? (
        <View style={styles.pressureList}>
          {analytics.pressure.map((row) => (
            <PressureRow
              key={row.projectId ?? 'inbox'}
              maximum={maximum}
              row={row}
            />
          ))}
        </View>
      ) : (
        <Text style={styles.emptyText}>{labels.noPlannedTasks}</Text>
      )}
    </View>
  );
};

const WeekdayColumn = ({
  labels,
  value,
}: {
  labels: Translation['statistics'];
  value: WeekdayRate;
}) => {
  const height = value.rate === null ? 3 : Math.max(6, value.rate * 1.12);
  const label = labels.weekdays[value.weekday];

  return (
    <View style={styles.weekdayColumn}>
      <Text style={styles.weekdayRate}>
        {value.rate === null ? '–' : `${value.rate}%`}
      </Text>
      <View style={styles.weekdayBarArea}>
        <View
          style={[
            styles.weekdayBar,
            value.rate === null && styles.barEmpty,
            { height },
          ]}
        />
      </View>
      <Text numberOfLines={1} style={styles.weekdayLabel}>
        {label.replace(label.startsWith('周') ? '周' : '', '')}
      </Text>
    </View>
  );
};

export const WeekdayChart = ({
  analytics,
  labels,
}: {
  analytics: TaskAnalytics;
  labels: Translation['statistics'];
}) => (
  <View style={styles.card}>
    <SectionHeader
      description={labels.weeklyDescription}
      title={labels.weeklyTitle}
    />
    <View style={styles.weekdayChart}>
      {analytics.weekdays.map((weekday) => (
        <WeekdayColumn
          key={weekday.weekday}
          labels={labels}
          value={weekday}
        />
      ))}
    </View>
  </View>
);
