import { Pressable, StyleSheet, Text, View } from 'react-native';

import { color, shadow } from '../../theme';

export interface SegmentOption<T extends string | number> {
  label: string;
  value: T;
}

/**
 * A small pill switch for choosing one of a few views, used for Month/Week on
 * the calendar and List/Board on Projects. Selected state is exposed through
 * `aria-selected` because React Native Web does not forward
 * `accessibilityState.selected`.
 */
function SegmentedControl<T extends string | number>({
  onChange,
  options,
  value,
}: {
  onChange: (value: T) => void;
  options: SegmentOption<T>[];
  value: T;
}) {
  return (
    <View accessibilityRole="tablist" style={styles.track}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            {...({ 'aria-selected': active } as object)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            key={String(option.value)}
            onPress={() => onChange(option.value)}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <Text style={[styles.text, active && styles.textActive]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    backgroundColor: color.surfaceSunken,
    borderRadius: 9,
    flexDirection: 'row',
    padding: 2,
  },
  segment: {
    borderRadius: 7,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  segmentActive: {
    backgroundColor: color.surfaceSolid,
    ...shadow.card,
  },
  text: {
    color: color.textTertiary,
    fontSize: 11,
    fontWeight: '600',
  },
  textActive: {
    color: color.textPrimary,
  },
});

export default SegmentedControl;
