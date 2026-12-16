import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { color } from '../../theme';
import { type } from '../../theme/typography';

/**
 * The title block shared by every page, so "项目", "已完成", "回收站" and the
 * rest sit on the same baseline, size and spacing. Actions float to the right;
 * a leading element (back button, icon) sits before the title.
 *
 * The page owns its horizontal padding; this only lays out the row.
 */
const PageHeader = ({
  actions,
  compact = false,
  leading,
  style,
  subtitle,
  title,
}: {
  actions?: React.ReactNode;
  compact?: boolean;
  leading?: React.ReactNode;
  style?: object;
  subtitle?: string | null;
  title: string;
}) => (
  <View style={[styles.row, compact && styles.rowCompact, style]}>
    {leading ? <View style={styles.leading}>{leading}</View> : null}
    <View style={styles.copy}>
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        style={[
          styles.title,
          compact ? type.pageTitleCompact : type.pageTitle,
        ]}
      >
        {title}
      </Text>
      {subtitle ? (
        <Text numberOfLines={2} style={styles.subtitle}>
          {subtitle}
        </Text>
      ) : null}
    </View>
    {actions ? <View style={styles.actions}>{actions}</View> : null}
  </View>
);

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 40,
  },
  rowCompact: {
    minHeight: 34,
  },
  leading: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
  },
  title: {
    color: color.textPrimary,
  },
  subtitle: {
    ...type.pageSubtitle,
    color: color.textSecondary,
    marginTop: 2,
  },
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
});

export default PageHeader;
