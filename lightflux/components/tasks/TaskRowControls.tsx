import { useState } from 'react';
import {
  GestureResponderEvent,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import IconButton from '../ui/IconButton';
import Tooltip from '../ui/Tooltip';
import { DESKTOP_LAYOUT_BREAKPOINT } from '../../config/layout';
import { color, shadow } from '../../theme';

export const TaskNestingIndicator = () => (
  <Text style={styles.nestingIndicator}>↳</Text>
);

export const TaskCheckbox = ({
  completed,
  markActive,
  markComplete,
  muted = false,
  onPress,
  uncheckedBorderColor = color.borderStrong,
}: {
  completed: boolean;
  markActive: string;
  markComplete: string;
  muted?: boolean;
  onPress: () => void;
  uncheckedBorderColor?: string;
}) => {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const label = completed ? markActive : markComplete;

  return (
    <View style={styles.checkboxWrapper}>
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: completed }}
        hitSlop={8}
        onBlur={() => setFocused(false)}
        onFocus={() => setFocused(true)}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        onPress={onPress}
        style={({ pressed }) => [
          styles.checkbox,
          {
            backgroundColor: completed
              ? muted
                ? color.textQuaternary
                : color.accentText
              : hovered
                ? color.accentSoft
                : 'transparent',
            borderColor: completed
              ? muted
                ? color.borderStrong
                : color.accent
              : hovered
                ? color.accentMuted
                : uncheckedBorderColor,
          },
          focused && styles.checkboxFocused,
          pressed && styles.pressed,
        ]}
      >
        {completed ? <Text style={styles.checkmark}>✓</Text> : null}
      </Pressable>
      <Tooltip label={label} visible={hovered || focused} />
    </View>
  );
};

export const TaskMoreButton = ({
  label,
  onPress,
}: {
  label: string;
  onPress: (event: GestureResponderEvent) => void;
}) => {
  const { width } = useWindowDimensions();
  const narrow = width < DESKTOP_LAYOUT_BREAKPOINT;

  return (
    <View
      {...({ dataSet: { lfMore: '' } } as object)}
      style={styles.moreButtonPosition}
    >
      <IconButton
        icon={narrow ? 'options-outline' : 'ellipsis-horizontal'}
        label={label}
        onPress={onPress}
        size="compact"
        variant={narrow ? 'primary' : 'transparent'}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  checkboxWrapper: {
    position: 'relative',
  },
  checkbox: {
    alignItems: 'center',
    borderRadius: 7,
    borderWidth: 1.5,
    height: 20,
    justifyContent: 'center',
    width: 20,
  },
  checkboxFocused: {
    borderColor: color.accentBorder,
    ...shadow.accent,
  },
  checkmark: {
    color: color.textOnAccent,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 15,
  },
  nestingIndicator: {
    color: color.textTertiary,
    fontSize: 12,
    marginRight: 6,
  },
  moreButtonPosition: {
    marginLeft: 4,
  },
  pressed: {
    opacity: 0.68,
  },
});
