import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { DockIconStyle } from '../../services/desktopRuntime';
import styles from './styles';
import { color } from '../../theme';

/**
 * A mini rendition of a Dock icon so the choice can be made by eye.
 * The checkmark and the two marks are drawn, not the real artwork.
 */
const DockIconPreview = ({
  selected,
  style,
}: {
  selected: boolean;
  style: DockIconStyle;
}) => (
  <View
    style={[
      styles.dockIconPreview,
      style === 'paper' && styles.dockIconPaper,
      style === 'graphite' && styles.dockIconGraphite,
      selected && styles.dockIconPreviewSelected,
    ]}
  >
    <Ionicons
      color={style === 'paper' ? color.dockFlux : color.dockPaper}
      name="checkmark"
      size={26}
    />
    <View
      style={[
        styles.dockIconLine,
        style === 'paper' && styles.dockIconLinePaper,
      ]}
    />
    <View
      style={[
        styles.dockIconDot,
        style === 'paper' && styles.dockIconDotPaper,
      ]}
    />
  </View>
);

/** One selectable Dock icon option, used by the Dock page. */
export const DockIconOption = ({
  label,
  onFocusChange,
  onSelect,
  selected,
  style,
}: {
  label: string;
  onFocusChange: (focused: boolean) => void;
  onSelect: (style: DockIconStyle) => void;
  selected: boolean;
  style: DockIconStyle;
}) => {
  const [hovered, setHovered] = useState(false);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onBlur={() => {
        setHovered(false);
        onFocusChange(false);
      }}
      onFocus={() => onFocusChange(true)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onPress={() => onSelect(style)}
      style={({ pressed }) => [
        styles.dockIconOption,
        selected && styles.dockIconOptionSelected,
        hovered && styles.dockIconOptionHovered,
        pressed && styles.controlPressed,
      ]}
    >
      <DockIconPreview selected={selected} style={style} />
      <Text
        style={[styles.dockIconLabel, selected && styles.dockIconLabelSelected]}
      >
        {label}
      </Text>
    </Pressable>
  );
};

export default DockIconPreview;
