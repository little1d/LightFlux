import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COMPACT_MOBILE_HEIGHT_BREAKPOINT } from '../../config/layout';
import { color, shadow } from '../../theme';

const FLOATING_GAP = 12;
const NAVIGATION_DIVIDER_WIDTH = 1;

const MobileQuickAddButton = ({
  insideContentPane = false,
  label,
  onPress,
}: {
  insideContentPane?: boolean;
  label: string;
  onPress: () => void;
}) => {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const navigationHeight =
    height < COMPACT_MOBILE_HEIGHT_BREAKPOINT ? 48 : 58;

  return (
    <View
      style={[
        styles.position,
        {
          bottom: insideContentPane
            ? FLOATING_GAP - NAVIGATION_DIVIDER_WIDTH
            : navigationHeight + insets.bottom + FLOATING_GAP,
        },
      ]}
    >
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          pressed && styles.buttonPressed,
        ]}
      >
        <Ionicons color={color.textOnAccent} name="add" size={27} />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  position: {
    position: 'absolute',
    right: 18,
    zIndex: 60,
  },
  button: {
    alignItems: 'center',
    backgroundColor: color.accent,
    borderRadius: 26,
    height: 52,
    justifyContent: 'center',
    ...shadow.accent,
    width: 52,
  },
  buttonPressed: {
    backgroundColor: color.accentHover,
    transform: [{ scale: 0.94 }],
  },
});

export default MobileQuickAddButton;
