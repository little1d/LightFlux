import { Pressable, StyleSheet, Text } from 'react-native';
import { color } from '../../../theme';

interface SegmentProps {
  label: string;
  onPress: () => void;
  selected: boolean;
}

/**
 * A single selectable chip. Used for the leap-day and leap-month policies, the
 * reminder offsets and the colour-independent toggles, which is why callers
 * import it as `ToggleChip` when the choice is not mutually exclusive.
 */
const Segment = ({ label, onPress, selected }: SegmentProps) => (
  <Pressable
    accessibilityRole="radio"
    accessibilityState={{ checked: selected }}
    onPress={onPress}
    style={({ pressed }) => [
      styles.segment,
      selected && styles.segmentSelected,
      pressed && styles.pressed,
    ]}
  >
    <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>
      {label}
    </Text>
  </Pressable>
);

const styles = StyleSheet.create({
  segment: {
    backgroundColor: color.surfaceSunken,
    borderColor: color.borderSubtle,
    borderRadius: 9,
    borderWidth: 1,
    marginBottom: 5,
    marginRight: 5,
    minHeight: 32,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  segmentSelected: {
    backgroundColor: color.accentSoft,
    borderColor: color.accentBorder,
  },
  segmentText: {
    color: color.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  segmentTextSelected: {
    color: color.accentText,
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.98 }],
  },
});

export default Segment;
