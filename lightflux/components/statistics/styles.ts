import { StyleSheet } from 'react-native';
import { color, shadow } from '../../theme';
import { type } from '../../theme/typography';

/**
 * Statistics styles. The page is deliberately plain: one overview strip, the
 * trend chart as the focal surface, insights as a list, and two smaller
 * charts. No colored side bars, eyebrows or boxes nested inside boxes; color
 * is reserved for data (bars) and for state that needs attention (overdue).
 */
const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scroll: {
    alignSelf: 'center',
    maxWidth: 1080,
    width: '100%',
  },
  content: {
    paddingBottom: 42,
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  header: {
    marginBottom: 18,
  },
  backButton: {
    alignItems: 'center',
    backgroundColor: color.surfaceSolid,
    borderColor: color.borderDefault,
    borderRadius: 12,
    borderWidth: 1,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  backButtonPressed: {
    backgroundColor: color.surfaceHover,
    transform: [{ scale: 0.94 }],
  },
  // Range tabs and the period sit on one line: what you are looking at, then
  // exactly which dates that covers.
  rangeRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 14,
  },
  rangeSelector: {
    backgroundColor: color.surfaceSunken,
    borderRadius: 10,
    flexDirection: 'row',
    padding: 3,
  },
  rangeButton: {
    alignItems: 'center',
    borderRadius: 8,
    justifyContent: 'center',
    minHeight: 30,
    paddingHorizontal: 14,
  },
  rangeButtonSelected: {
    backgroundColor: color.surfaceSolid,
    ...shadow.card,
  },
  rangeText: {
    color: color.textSecondary,
    fontSize: 13,
    fontWeight: '500',
  },
  rangeTextSelected: {
    color: color.textPrimary,
    fontWeight: '600',
  },
  periodRow: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  periodText: {
    color: color.textSecondary,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  estimatedPill: {
    backgroundColor: color.warningSoft,
    borderRadius: 8,
    marginLeft: 9,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  estimatedText: {
    color: color.warningText,
    fontSize: 11,
    fontWeight: '600',
  },
  summary: {
    color: color.textPrimary,
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 14,
  },
  // One surface for all four numbers, divided by hairlines.
  overview: {
    backgroundColor: color.surfaceCard,
    borderColor: color.borderSubtle,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    overflow: 'hidden',
  },
  overviewCell: {
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  overviewCellDivided: {
    borderLeftColor: color.borderSubtle,
    borderLeftWidth: 1,
  },
  overviewCellNextRow: {
    borderTopColor: color.borderSubtle,
    borderTopWidth: 1,
  },
  metricLabel: {
    color: color.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  metricValue: {
    color: color.textPrimary,
    fontSize: 26,
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
    letterSpacing: -0.4,
    marginTop: 6,
  },
  metricValueDanger: {
    color: color.dangerText,
  },
  metricDetail: {
    ...type.caption,
    color: color.textTertiary,
    marginTop: 4,
  },
  lowData: {
    alignItems: 'center',
    borderColor: color.borderSubtle,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  lowDataBody: {
    flex: 1,
  },
  lowDataTitle: {
    color: color.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  lowDataText: {
    color: color.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 3,
  },
  card: {
    backgroundColor: color.surfaceCard,
    borderColor: color.borderSubtle,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 16,
    padding: 20,
  },
  // A section without its own surface: a heading and content on the canvas.
  section: {
    marginTop: 26,
  },
  sectionHeader: {
    flex: 1,
  },
  sectionTitle: {
    ...type.sectionTitle,
    color: color.textPrimary,
  },
  sectionDescription: {
    ...type.caption,
    color: color.textSecondary,
    marginTop: 3,
  },
  trendHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  legend: {
    alignItems: 'center',
    flexDirection: 'row',
    marginTop: 3,
  },
  legendItem: {
    alignItems: 'center',
    flexDirection: 'row',
    marginLeft: 14,
  },
  legendDot: {
    borderRadius: 3,
    height: 9,
    marginRight: 6,
    width: 11,
  },
  legendPlanned: {
    backgroundColor: color.accentSoftHover,
    borderColor: color.accentBorder,
    borderWidth: 1,
  },
  legendCompleted: {
    backgroundColor: color.accent,
  },
  legendPending: {
    backgroundColor: color.warningSoft,
    borderColor: color.warning,
    borderWidth: 1,
  },
  legendText: {
    color: color.textSecondary,
    fontSize: 12,
  },
  chart: {
    marginTop: 18,
    paddingLeft: 30,
    position: 'relative',
  },
  chartGridLine: {
    backgroundColor: color.borderSubtle,
    height: 1,
    left: 30,
    position: 'absolute',
    right: 0,
  },
  chartBaseline: {
    backgroundColor: color.borderDefault,
  },
  chartGridLabel: {
    color: color.textTertiary,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    position: 'absolute',
    right: '100%',
    textAlign: 'right',
    top: -7,
    width: 24,
  },
  chartBuckets: {
    bottom: 0,
    flexDirection: 'row',
    left: 38,
    position: 'absolute',
    right: 3,
    top: 0,
  },
  chartBucket: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'flex-end',
    minWidth: 42,
  },
  chartBars: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    justifyContent: 'center',
    width: '100%',
  },
  barStack: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginHorizontal: 2,
    maxWidth: 26,
    width: '30%',
  },
  barValue: {
    color: color.textTertiary,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    marginBottom: 3,
  },
  barValueStrong: {
    color: color.textPrimary,
    fontWeight: '600',
  },
  plannedBar: {
    backgroundColor: color.accentSoftHover,
    borderColor: color.accentBorder,
    borderRadius: 5,
    borderWidth: 1,
    width: '100%',
  },
  completedBar: {
    backgroundColor: color.accent,
    borderRadius: 5,
    width: '100%',
  },
  // An empty bucket keeps a faint baseline mark so the axis stays readable
  // without pretending there was data.
  barEmpty: {
    opacity: 0.35,
  },
  chartBucketLabel: {
    color: color.textSecondary,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    marginTop: 8,
    maxWidth: 80,
  },
  insightList: {
    marginTop: 8,
  },
  insight: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
  },
  insightDivided: {
    borderTopColor: color.borderSubtle,
    borderTopWidth: 1,
  },
  insightIcon: {
    marginTop: 2,
  },
  insightBody: {
    flex: 1,
  },
  insightTitle: {
    color: color.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  insightDescription: {
    color: color.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 2,
  },
  insightAction: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
    marginTop: 2,
  },
  insightActionText: {
    color: color.accentText,
    fontSize: 13,
    fontWeight: '500',
  },
  lowerGrid: {
    flexDirection: 'row',
    gap: 16,
  },
  lowerGridCompact: {
    flexDirection: 'column',
    gap: 0,
  },
  lowerCell: {
    flex: 1,
  },
  pressureList: {
    gap: 14,
    marginTop: 16,
  },
  pressureRow: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  pressureName: {
    color: color.textPrimary,
    fontSize: 12,
    marginRight: 10,
    width: 72,
  },
  pressureTrack: {
    flex: 1,
    height: 10,
  },
  pressureScale: {
    backgroundColor: color.warningSoft,
    borderRadius: 6,
    height: 10,
    overflow: 'hidden',
  },
  pressureCompleted: {
    backgroundColor: color.accent,
    height: '100%',
  },
  pressureValue: {
    color: color.textSecondary,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    marginLeft: 10,
    textAlign: 'right',
    width: 52,
  },
  emptyText: {
    color: color.textSecondary,
    fontSize: 13,
    marginVertical: 26,
    textAlign: 'center',
  },
  weekdayChart: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    height: 174,
    justifyContent: 'space-between',
    marginTop: 12,
  },
  weekdayColumn: {
    alignItems: 'center',
    flex: 1,
  },
  weekdayRate: {
    color: color.textSecondary,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    marginBottom: 5,
  },
  weekdayBarArea: {
    alignItems: 'center',
    borderBottomColor: color.borderDefault,
    borderBottomWidth: 1,
    height: 120,
    justifyContent: 'flex-end',
    width: '100%',
  },
  // Same accent as the trend's completed bars: one meaning, one color.
  weekdayBar: {
    backgroundColor: color.accent,
    borderRadius: 5,
    maxWidth: 28,
    width: '50%',
  },
  weekdayLabel: {
    color: color.textSecondary,
    fontSize: 12,
    marginTop: 7,
    maxWidth: 42,
  },
  definitionText: {
    ...type.caption,
    color: color.textTertiary,
    marginTop: 22,
    paddingHorizontal: 2,
  },
  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  contentCompact: {
    paddingBottom: 24,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  headerCompact: {
    marginBottom: 14,
  },
});

export default styles;
