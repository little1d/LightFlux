import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { color, shadow } from '../../theme';

export type TooltipPosition = 'top' | 'right' | 'bottom' | 'left';

interface TooltipProps {
  appearance?: 'dark' | 'light';
  label: string;
  position?: TooltipPosition;
  visible: boolean;
}

const Tooltip = ({
  appearance = 'dark',
  label,
  position = 'top',
  visible,
}: TooltipProps) => {
  if (!visible || Platform.OS !== 'web') {
    return null;
  }

  return (
    <View
      accessibilityElementsHidden
      aria-hidden
      style={[
        styles.tooltip,
        appearance === 'light' && styles.tooltipLight,
        styles[position],
      ]}
    >
      <Text
        numberOfLines={1}
        style={[styles.label, appearance === 'light' && styles.labelLight]}
      >
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  tooltip: {
    backgroundColor: color.surfaceInverse,
    borderColor: color.borderInverse,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 6,
    pointerEvents: 'none',
    position: 'absolute',
    ...shadow.float,
    zIndex: 5000,
  },
  tooltipLight: {
    backgroundColor: color.surfaceSolid,
    borderColor: color.borderDefault,
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 7,
    ...shadow.float,
  },
  label: {
    color: color.textOnInverse,
    fontSize: 10,
    fontWeight: '600',
  },
  labelLight: {
    color: color.textPrimary,
    fontSize: 12,
    fontWeight: '400',
  },
  top: {
    alignSelf: 'center',
    bottom: '100%',
    marginBottom: 8,
  },
  right: {
    left: '100%',
    marginLeft: 8,
    top: 2,
  },
  bottom: {
    alignSelf: 'center',
    marginTop: 8,
    top: '100%',
  },
  left: {
    marginRight: 8,
    right: '100%',
    top: 2,
  },
});

export default Tooltip;
