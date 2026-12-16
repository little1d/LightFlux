import { Text, View } from 'react-native';

import styles from './styles';

export interface OverviewMetric {
  detail: string;
  label: string;
  /** Only state that needs attention gets a color; everything else is ink. */
  tone?: 'danger';
  value: string;
}

/**
 * The period's numbers as one calm strip: four values on a single surface,
 * separated by hairlines. Replaces four separate rounded cards with colored
 * side bars, which read as decoration rather than data.
 */
export const MetricOverview = ({
  columns,
  metrics,
}: {
  /** 4 on wide windows, 2 on narrow ones. */
  columns: 2 | 4;
  metrics: OverviewMetric[];
}) => (
  <View style={styles.overview}>
    {metrics.map((metric, index) => {
      const firstInRow = index % columns === 0;
      const firstRow = index < columns;
      return (
        <View
          key={metric.label}
          style={[
            styles.overviewCell,
            { width: columns === 4 ? '25%' : '50%' },
            !firstInRow && styles.overviewCellDivided,
            !firstRow && styles.overviewCellNextRow,
          ]}
        >
          <Text style={styles.metricLabel}>{metric.label}</Text>
          <Text
            style={[
              styles.metricValue,
              metric.tone === 'danger' && styles.metricValueDanger,
            ]}
          >
            {metric.value}
          </Text>
          <Text style={styles.metricDetail}>{metric.detail}</Text>
        </View>
      );
    })}
  </View>
);

export const SectionHeader = ({
  description,
  title,
}: {
  description?: string;
  title: string;
}) => (
  <View style={styles.sectionHeader}>
    <Text accessibilityRole="header" style={styles.sectionTitle}>
      {title}
    </Text>
    {description ? (
      <Text style={styles.sectionDescription}>{description}</Text>
    ) : null}
  </View>
);
