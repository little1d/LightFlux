import Ionicons from '@expo/vector-icons/Ionicons';
import { ComponentProps, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { color, shadow } from '../../theme';

export type ButtonVariant = 'primary' | 'glass' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'small' | 'medium' | 'large';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  /** Hides the visible label (icon-only) while keeping it for screen readers. */
  iconOnly?: boolean;
  accessibilityLabel?: string;
  disabled?: boolean;
  /** Stretches to the container width. */
  fill?: boolean;
  icon?: ComponentProps<typeof Ionicons>['name'];
  loading?: boolean;
  onFocusChange?: (focused: boolean) => void;
  size?: ButtonSize;
  testID?: string;
  /**
   * primary: the one main action on screen, solid violet.
   * glass: frosted, for standalone actions on the canvas.
   * secondary: soft violet tint, for actions inside cards.
   * ghost: no fill until hovered, for low-emphasis actions.
   * danger: destructive actions.
   */
  variant?: ButtonVariant;
}

/**
 * The shared button. Hover lift, the light sweep and the press squeeze are CSS
 * on `[data-lf-button]` (see config/webBaseStyles.ts) so they run on the
 * compositor and respect "reduce motion"; colors change here with state.
 */
const Button = ({
  accessibilityLabel,
  disabled = false,
  fill = false,
  icon,
  iconOnly = false,
  label,
  loading = false,
  onFocusChange,
  onPress,
  size = 'medium',
  testID,
  variant = 'primary',
}: ButtonProps) => {
  const [hovered, setHovered] = useState(false);
  const inactive = disabled || loading;
  const tone = TONES[variant];
  const metrics = SIZES[size];
  const foreground = inactive && variant === 'primary' ? color.textOnAccent : tone.text;

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: inactive }}
      // React Native Web renders dataSet as data-* attributes.
      {...({ dataSet: { lfButton: variant } } as object)}
      disabled={inactive}
      onBlur={() => onFocusChange?.(false)}
      onFocus={() => onFocusChange?.(true)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onPress={onPress}
      style={[
        styles.base,
        {
          borderRadius: metrics.radius,
          height: metrics.height,
          paddingHorizontal: iconOnly ? 0 : metrics.padding,
          width: iconOnly ? metrics.height : undefined,
        },
        fill && styles.fill,
        tone.rest,
        hovered && !inactive && tone.hover,
        inactive && (variant === 'primary' ? styles.primaryDisabled : styles.disabled),
      ]}
      testID={testID}
    >
      {loading ? (
        <ActivityIndicator color={foreground} size="small" />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <Ionicons color={foreground} name={icon} size={metrics.icon} />
          ) : null}
          {iconOnly ? null : (
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                { color: foreground, fontSize: metrics.font },
                icon && styles.labelWithIcon,
              ]}
            >
              {label}
            </Text>
          )}
        </View>
      )}
    </Pressable>
  );
};

const SIZES: Record<
  ButtonSize,
  { font: number; height: number; icon: number; padding: number; radius: number }
> = {
  small: { font: 12, height: 30, icon: 14, padding: 11, radius: 9 },
  medium: { font: 13, height: 36, icon: 16, padding: 14, radius: 11 },
  large: { font: 14, height: 44, icon: 18, padding: 18, radius: 14 },
};

const blur = {
  backdropFilter: 'blur(18px) saturate(170%)',
  WebkitBackdropFilter: 'blur(18px) saturate(170%)',
} as object;

const TONES: Record<ButtonVariant, { hover: object; rest: object; text: string }> = {
  primary: {
    rest: { backgroundColor: color.accent, ...shadow.accent },
    hover: { backgroundColor: color.accentHover, ...shadow.accentHover },
    text: color.textOnAccent,
  },
  glass: {
    rest: {
      backgroundColor: color.buttonGlass,
      borderColor: color.borderGlass,
      ...shadow.card,
      ...blur,
    },
    hover: { backgroundColor: color.buttonGlassHover, ...shadow.float },
    text: color.textPrimary,
  },
  secondary: {
    rest: { backgroundColor: color.accentSoft },
    hover: { backgroundColor: color.accentSoftHover },
    text: color.accentText,
  },
  ghost: {
    rest: { backgroundColor: 'transparent' },
    hover: { backgroundColor: color.surfaceHover },
    text: color.textSecondary,
  },
  danger: {
    rest: { backgroundColor: 'transparent', borderColor: color.dangerBorder },
    hover: { backgroundColor: color.dangerSoft },
    text: color.dangerText,
  },
};

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    borderColor: 'transparent',
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  fill: {
    alignSelf: 'stretch',
  },
  content: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  label: {
    fontWeight: '600',
  },
  labelWithIcon: {
    marginLeft: 6,
  },
  disabled: {
    opacity: 0.45,
  },
  primaryDisabled: {
    backgroundColor: color.accentMuted,
    boxShadow: 'none',
  } as object,
});

export default Button;
