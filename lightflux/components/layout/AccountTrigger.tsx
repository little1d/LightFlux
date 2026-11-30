import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import Avatar from '../ui/Avatar';
import Tooltip from '../ui/Tooltip';
import { color, shadow } from '../../theme';

interface AccountTriggerProps {
  active: boolean;
  label: string;
  onPress: () => void;
  tooltipPosition: 'right' | 'bottom';
}

/**
 * The settings entry point, shown as the user's avatar. A ring marks it while
 * Settings or Statistics is open, and on hover or keyboard focus.
 */
const AccountTrigger = ({
  active,
  label,
  onPress,
  tooltipPosition,
}: AccountTriggerProps) => {
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);

  return (
    <View style={styles.accountTrigger}>
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        {...({ dataSet: { lfButton: 'avatar' } } as object)}
        onBlur={() => setFocused(false)}
        onFocus={() => setFocused(true)}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        onPress={onPress}
        style={[
          styles.ring,
          active && styles.ringActive,
          (hovered || focused) && styles.ringFocused,
        ]}
      >
        <Avatar size={34} />
      </Pressable>
      <Tooltip label={label} position={tooltipPosition} visible={hovered || focused} />
    </View>
  );
};

const styles = StyleSheet.create({
  accountTrigger: {
    position: 'relative',
  },
  ring: {
    borderColor: 'transparent',
    borderRadius: 13,
    borderWidth: 2,
    padding: 1,
  },
  ringActive: {
    borderColor: color.accent,
  },
  ringFocused: {
    borderColor: color.accentBorder,
    ...shadow.accent,
  },
});

export default AccountTrigger;
