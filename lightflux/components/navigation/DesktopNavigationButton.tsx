import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import Tooltip from '../ui/Tooltip';
import { color, shadow } from '../../theme';

interface DesktopNavigationButtonProps {
  icon: ComponentProps<typeof Ionicons>['name'];
  isActive: boolean;
  label: string;
  onPress: () => void;
}

/** One icon button in the desktop sidebar, with its tooltip. */
const DesktopNavigationButton = ({
  icon,
  isActive,
  label,
  onPress,
}: DesktopNavigationButtonProps) => {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.desktopNavigationButton}>
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="tab"
        accessibilityState={{ selected: isActive }}
        // React Native Web does not forward `selected` from accessibilityState.
        {...({ 'aria-selected': isActive } as object)}
        onBlur={() => setFocused(false)}
        onFocus={() => setFocused(true)}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        onPress={onPress}
        style={({ pressed }) => [
          styles.navigationButton,
          isActive && styles.navigationButtonActive,
          hovered && !isActive && styles.navigationButtonHovered,
          focused && styles.navigationButtonFocused,
          pressed && styles.navigationButtonPressed,
        ]}
      >
        <Ionicons
          color={isActive ? color.accentText : hovered ? color.textSecondary : color.textTertiary}
          name={icon}
          size={22}
        />
      </Pressable>
      <Tooltip
        label={label}
        position="right"
        visible={(hovered || focused) && !isActive}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  desktopNavigationButton: {
    position: 'relative',
  },
  navigationButton: {
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    borderRadius: 15,
    borderWidth: 2,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  navigationButtonActive: {
    backgroundColor: color.accentSoftHover,
  },
  navigationButtonHovered: {
    backgroundColor: color.accentSoft,
    transform: [{ translateY: -1 }],
  },
  navigationButtonFocused: {
    borderColor: color.accentBorder,
    ...shadow.accent,
  },
  navigationButtonPressed: {
    opacity: 0.72,
    transform: [{ scale: 0.93 }],
  },
});

export default DesktopNavigationButton;
