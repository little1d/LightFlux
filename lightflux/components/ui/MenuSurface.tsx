import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type ViewStyle,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { clampMenuPosition } from './menuPosition';
import Portal from './Portal';
import { color, glass, shadow } from '../../theme';

export interface MenuSurfacePosition {
  x: number;
  y: number;
}

// React Native Web makes every View `position: relative` by default, so a
// plain `absolute` overlay resolves against the nearest ancestor View instead
// of the window. That doubled the menu's viewport coordinates and pushed menus
// triggered far from the top-left (e.g. the Settings language select) fully
// off-screen. `fixed` anchors the overlay to the viewport regardless of
// ancestor positioning. RNW supports it at runtime even though its style types
// omit the value, so it is applied through a cast.
const webFixedPosition = { position: 'fixed' } as unknown as ViewStyle;

interface MenuSurfaceProps {
  accessibilityLabel?: string;
  allowOverflow?: boolean;
  children: React.ReactNode;
  closeLabel?: string;
  estimatedHeight?: number;
  onClose: () => void;
  /** Return true to consume Escape (e.g. leave a sub-panel) without closing. */
  onEscape?: () => boolean;
  position?: MenuSurfacePosition;
  presentation?: 'menu' | 'sheet';
  width?: number;
}

const MenuSurface = ({
  accessibilityLabel,
  allowOverflow = false,
  children,
  closeLabel = 'Close menu',
  estimatedHeight = 220,
  onClose,
  onEscape,
  position,
  presentation = 'menu',
  width = 220,
}: MenuSurfaceProps) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const motion = useRef(new Animated.Value(0)).current;
  const viewport = useWindowDimensions();
  const isSheet = presentation === 'sheet';

  useEffect(() => {
    const useNativeDriver = false;
    // Short and ease-out: a context menu should appear, not bounce.
    Animated.parallel([
      Animated.timing(opacity, {
        duration: 90,
        easing: Easing.out(Easing.quad),
        toValue: 1,
        useNativeDriver,
      }),
      Animated.timing(motion, {
        duration: 120,
        easing: Easing.out(Easing.cubic),
        toValue: 1,
        useNativeDriver,
      }),
    ]).start();
  }, [motion, opacity]);

  useEffect(() => {

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        // Claim the key so the shell handler does not also close task details.
        event.preventDefault();
        event.stopPropagation();
        if (onEscape?.()) {
          return;
        }
        onClose();
      }
    };
    document.addEventListener('keydown', closeOnEscape, true);
    return () => document.removeEventListener('keydown', closeOnEscape, true);
  }, [onClose, onEscape]);

  const resolvedWebWidth = Math.min(
    width,
    Math.max(0, viewport.width - 24),
  );
  const surfacePosition =
    position && !isSheet
      ? (() => {
          const clamped = clampMenuPosition(
            position,
            viewport,
            resolvedWebWidth,
            estimatedHeight,
          );
          return { left: clamped.x, top: clamped.y };
        })()
      : undefined;
  const isAnchored = Boolean(position) && !isSheet;

  const surface = (
    <SafeAreaView
      edges={isSheet ? ['bottom'] : []}
      style={[
        !isSheet && styles.position,
        isSheet
          ? styles.sheetPosition
          : isAnchored
            ? styles.anchoredPosition
            : styles.mobilePosition,
        {
          width: isAnchored ? resolvedWebWidth : undefined,
        },
        surfacePosition,
      ]}
    >
      <Animated.View
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="menu"
        style={[
          styles.surface,
          isSheet && styles.sheetSurface,
          allowOverflow && styles.surfaceOverflow,
          {
            maxHeight: isSheet
              ? Math.max(240, Math.round(viewport.height * 0.82))
              : undefined,
            opacity,
            transform: [
              {
                translateY: motion.interpolate({
                  inputRange: [0, 1],
                  outputRange: [isSheet ? 18 : -4, 0],
                }),
              },
              {
                scale: motion.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.96, 1],
                }),
              },
            ],
          },
        ]}
      >
        {children}
      </Animated.View>
    </SafeAreaView>
  );

  const content = (
    <View style={[styles.overlay, isSheet && styles.sheetOverlay]}>
      <Pressable
        accessibilityLabel={closeLabel}
        onPress={onClose}
        style={StyleSheet.absoluteFill}
      />
      {isSheet ? (
        <KeyboardAvoidingView
          pointerEvents="box-none"
          style={styles.sheetKeyboardAvoider}
        >
          {surface}
        </KeyboardAvoidingView>
      ) : (
        surface
      )}
    </View>
  );

  if (Platform.OS === 'web') {
    // Portal to document.body so the overlay lives in the root stacking
    // context. Otherwise RNW's per-View stacking contexts and the Settings
    // cards' `overflow: hidden` clip the menu or paint it behind later
    // sections (the language dropdown vanishing under the statistics block).
    return (
      <Portal>
        <View style={[styles.webOverlay, webFixedPosition]}>{content}</View>
      </Portal>
    );
  }

  return (
    <Modal
      animationType="none"
      onRequestClose={onClose}
      transparent
      visible
    >
      {content}
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  sheetOverlay: {
    backgroundColor: color.textQuaternary,
  },
  webOverlay: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
    // RNW renders Modal hosts at z-index 9999. Menus opened from a modal must
    // stay above that host so their options receive pointer events.
    zIndex: 11000,
  },
  position: {
    position: 'absolute',
    zIndex: 1,
  },
  anchoredPosition: {},
  mobilePosition: {
    bottom: 12,
    left: 16,
    right: 16,
    width: undefined,
  },
  sheetPosition: {
    backgroundColor: color.surfaceSolid,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    overflow: 'hidden',
    width: '100%',
    zIndex: 1,
  },
  sheetKeyboardAvoider: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  surface: {
    ...glass.float,
    borderColor: color.borderDefault,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    padding: 6,
    ...shadow.float,
  },
  surfaceOverflow: {
    overflow: 'visible',
  },
  sheetSurface: {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderBottomWidth: 0,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingBottom: 12,
    paddingHorizontal: 12,
    paddingTop: 8,
  },
});

export default MenuSurface;
