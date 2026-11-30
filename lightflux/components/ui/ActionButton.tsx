import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
} from 'react-native';
import { color, shadow } from '../../theme';

interface ActionButtonProps {
  disabled?: boolean;
  label: string;
  onFocusChange?: (focused: boolean) => void;
  onPress: () => void;
  size?: 'small' | 'medium';
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
}

const ActionButton = ({
  disabled = false,
  label,
  onFocusChange,
  onPress,
  size = 'medium',
  variant = 'primary',
}: ActionButtonProps) => {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onBlur={() => {
        setFocused(false);
        onFocusChange?.(false);
      }}
      onFocus={() => {
        setFocused(true);
        onFocusChange?.(true);
      }}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        size === 'small' ? styles.small : styles.medium,
        styles[variant],
        hovered && !disabled && styles[`${variant}Hovered`],
        focused && !disabled && styles.focused,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text
        style={[
          styles.label,
          size === 'small' && styles.smallLabel,
          variant === 'primary'
            ? styles.lightLabel
            : variant === 'danger'
              ? styles.dangerLabel
              : styles.darkLabel,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    borderColor: 'transparent',
    borderRadius: 9,
    borderWidth: 2,
    justifyContent: 'center',
    paddingHorizontal: 13,
  },
  small: {
    minHeight: 32,
  },
  medium: {
    minHeight: 36,
  },
  primary: {
    backgroundColor: color.accent,
  },
  primaryHovered: {
    backgroundColor: color.accentHover,
  },
  secondary: {
    backgroundColor: color.accentSoftHover,
  },
  secondaryHovered: {
    backgroundColor: color.accentSoftHover,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  ghostHovered: {
    backgroundColor: color.surfacePressed,
  },
  danger: {
    backgroundColor: color.dangerSoft,
  },
  dangerHovered: {
    backgroundColor: color.dangerSoft,
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.98 }],
  },
  focused: {
    borderColor: color.accentBorder,
    ...shadow.accent,
  },
  disabled: {
    backgroundColor: color.textQuaternary,
    opacity: 0.78,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  smallLabel: {
    fontSize: 11,
  },
  lightLabel: {
    color: color.textOnAccent,
  },
  darkLabel: {
    color: color.textSecondary,
  },
  dangerLabel: {
    color: color.dangerText,
  },
});

export default ActionButton;
