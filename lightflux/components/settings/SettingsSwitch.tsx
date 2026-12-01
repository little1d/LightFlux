import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { color, shadow } from '../../theme';

const SIZES = {
  default: { width: 42, height: 24, thumb: 18 },
  compact: { width: 36, height: 20, thumb: 14 },
} as const;

export type SwitchSize = keyof typeof SIZES;

/**
 * The on/off control used across settings.
 *
 * Off shows a tinted track rather than a hairline, so the control reads as a
 * switch at rest. The thumb slides between the two ends; on web that motion and
 * the keyboard focus ring are CSS on `[data-lf-switch]`
 * (config/webBaseStyles.ts), which respects reduced motion and only rings on
 * keyboard focus.
 */
const SettingsSwitch = ({
  disabled = false,
  label,
  onChange,
  onFocusChange,
  size = 'default',
  value,
}: {
  disabled?: boolean;
  label: string;
  onChange: (value: boolean) => void;
  onFocusChange?: (focused: boolean) => void;
  size?: SwitchSize;
  value: boolean;
}) => {
  const [hovered, setHovered] = useState(false);
  const metrics = SIZES[size];
  const inset = (metrics.height - metrics.thumb) / 2;

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      // React Native Web does not forward `checked` from accessibilityState,
      // so the state is also set directly for screen readers.
      {...({ 'aria-checked': value, 'aria-disabled': disabled } as object)}
      disabled={disabled}
      onBlur={() => onFocusChange?.(false)}
      onFocus={() => onFocusChange?.(true)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onPress={() => onChange(!value)}
      // React Native Web only activates Space on role="button"; a switch must
      // also toggle on Space, without scrolling the page.
      {...({
        onKeyDown: (event: { key: string; preventDefault: () => void }) => {
          if (event.key === ' ' && !disabled) {
            event.preventDefault();
            onChange(!value);
          }
        },
      } as object)}
      // React Native Web renders dataSet as data-* attributes.
      {...({ dataSet: { lfSwitch: value ? 'on' : 'off' } } as object)}
      style={[
        styles.track,
        {
          borderRadius: metrics.height / 2,
          height: metrics.height,
          width: metrics.width,
        },
        value ? styles.trackOn : styles.trackOff,
        hovered && !disabled && (value ? styles.trackOnHover : styles.trackOffHover),
        disabled && styles.trackDisabled,
      ]}
      testID="lf-switch"
    >
      <View
        style={[
          styles.thumb,
          {
            borderRadius: metrics.thumb / 2,
            height: metrics.thumb,
            top: inset,
            width: metrics.thumb,
            transform: [
              { translateX: value ? metrics.width - metrics.thumb - inset : inset },
            ],
          },
        ]}
      />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  track: {
    position: 'relative',
  },
  trackOff: {
    backgroundColor: color.switchTrack,
  },
  trackOffHover: {
    backgroundColor: color.switchTrackHover,
  },
  trackOn: {
    backgroundColor: color.accent,
  },
  trackOnHover: {
    backgroundColor: color.accentHover,
  },
  trackDisabled: {
    opacity: 0.45,
  },
  thumb: {
    backgroundColor: color.switchThumb,
    ...shadow.switchThumb,
    left: 0,
    position: 'absolute',
  },
});

export default SettingsSwitch;
