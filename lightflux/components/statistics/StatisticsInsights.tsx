import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text, View } from 'react-native';

import { Translation } from '../../content';
import {
  AnalyticsInsight,
  TaskAnalytics,
} from '../../utils/taskAnalytics';
import { SectionHeader } from './StatisticsPrimitives';
import styles from './styles';
import { color } from '../../theme';

const insightContent = (
  insight: AnalyticsInsight,
  labels: Translation['statistics'],
  language: 'zh' | 'en',
) => {
  switch (insight.type) {
    case 'stable-days': {
      const separator = language === 'zh' ? '、' : ', ';
      const days = insight.weekdays
        .map((weekday) => labels.weekdays[weekday])
        .join(separator);
      return {
        icon: 'pulse-outline' as const,
        title: labels.stableTitle,
        description: labels.stableDescription(days, insight.advantage),
        warning: false,
      };
    }
    case 'project-pressure':
      return {
        icon: 'file-tray-stacked-outline' as const,
        title: labels.pressureInsightTitle(insight.projectName),
        description: labels.pressureInsightDescription(
          insight.pending,
          insight.overdue,
        ),
        warning: true,
      };
    case 'reduce-day':
      return {
        icon: 'calendar-outline' as const,
        title: labels.reduceTitle,
        description: labels.reduceDescription(
          labels.weekdays[insight.weekday],
          insight.gap,
        ),
        warning: false,
      };
    case 'building-history':
      return {
        icon: 'analytics-outline' as const,
        title: labels.buildingTitle,
        description: labels.buildingDescription,
        warning: false,
      };
  }
};

/**
 * Insights as a plain list: an icon, a sentence and, where it helps, a link.
 * No eyebrow, no nested tinted boxes and no colored edge; a warning is told by
 * its icon color alone.
 */
const StatisticsInsights = ({
  analytics,
  labels,
  language,
  onOpenProjects,
}: {
  analytics: TaskAnalytics;
  labels: Translation['statistics'];
  language: 'zh' | 'en';
  onOpenProjects: () => void;
}) => (
  <View style={styles.section}>
    <SectionHeader title={labels.insightsEyebrow} />
    <View style={styles.insightList}>
      {analytics.insights.map((insight, index) => {
        const content = insightContent(insight, labels, language);
        return (
          <View
            key={`${insight.type}-${index}`}
            style={[styles.insight, index > 0 && styles.insightDivided]}
          >
            <Ionicons
              color={content.warning ? color.warningText : color.textSecondary}
              name={content.icon}
              size={16}
              style={styles.insightIcon}
            />
            <View style={styles.insightBody}>
              <Text style={styles.insightTitle}>{content.title}</Text>
              <Text style={styles.insightDescription}>
                {content.description}
              </Text>
            </View>
            {insight.type === 'project-pressure' ? (
              <Pressable
                accessibilityRole="button"
                onPress={onOpenProjects}
                style={({ pressed }) => [
                  styles.insightAction,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.insightActionText}>
                  {labels.viewTasks}
                </Text>
                <Ionicons
                  color={color.accentText}
                  name="arrow-forward"
                  size={13}
                />
              </Pressable>
            ) : null}
          </View>
        );
      })}
    </View>
  </View>
);

export default StatisticsInsights;
