import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import styles from './styles';
import { color } from '../../theme';

/**
 * One titled card on a settings page. Pages are built from these, so a new
 * group of rows only needs a title and its `SettingRow`s.
 */
export const SettingsSection = ({
  children,
  compact = false,
  title,
}: {
  children: React.ReactNode;
  compact?: boolean;
  title?: string;
}) => (
  <View style={[styles.section, compact && styles.sectionCompact]}>
    {title ? (
      <Text
        style={[styles.sectionTitle, compact && styles.sectionTitleCompact]}
      >
        {title}
      </Text>
    ) : null}
    <View
      style={[
        styles.sectionCard,
        compact && styles.sectionCardCompact,
      ]}
    >
      {children}
    </View>
  </View>
);

/** The heading of the selected settings page. */
export const SettingsPageHeader = ({
  description,
  title,
}: {
  description?: string;
  title: string;
}) => (
  <View style={pageStyles.header}>
    <Text style={pageStyles.title}>{title}</Text>
    {description ? (
      <Text style={pageStyles.description}>{description}</Text>
    ) : null}
  </View>
);

const pageStyles = StyleSheet.create({
  header: {
    paddingBottom: 4,
    paddingTop: 2,
  },
  title: {
    color: color.textPrimary,
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  description: {
    color: color.textTertiary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
});
