import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import Button from './Button';
import { color, glass, shadow } from '../../theme';

export interface ConfirmationOptions {
  cancelText: string;
  confirmText: string;
  message: string;
  onConfirm: () => void;
  title: string;
}

type RequestConfirmation = (options: ConfirmationOptions) => void;

const ConfirmationContext = createContext<RequestConfirmation | null>(null);

const ConfirmationDialog = ({
  onCancel,
  onConfirm,
  options,
}: {
  onCancel: () => void;
  onConfirm: () => void;
  options: ConfirmationOptions;
}) => {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      duration: 140,
      toValue: 1,
      useNativeDriver: false,
    }).start();
  }, [progress]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCancel();
      }
    };
    document.addEventListener('keydown', closeOnEscape, true);
    return () => document.removeEventListener('keydown', closeOnEscape, true);
  }, [onCancel]);

  return (
    <Modal
      animationType="none"
      onRequestClose={onCancel}
      transparent
      visible
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityLabel={options.cancelText}
          onPress={onCancel}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View
          accessibilityRole="alert"
          accessibilityViewIsModal
          style={[
            styles.dialog,
            {
              opacity: progress,
              transform: [
                {
                  translateY: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [8, 0],
                  }),
                },
                {
                  scale: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.985, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <Text style={styles.title}>{options.title}</Text>
          <Text style={styles.message}>{options.message}</Text>
          <View style={styles.actions}>
            <Button
              label={options.cancelText}
              onPress={onCancel}
              variant="ghost"
            />
            <Button
              label={options.confirmText}
              onPress={onConfirm}
              variant="danger"
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

export const ConfirmationProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [options, setOptions] = useState<ConfirmationOptions | null>(null);
  const requestConfirmation = useCallback<RequestConfirmation>(
    (nextOptions) => setOptions(nextOptions),
    [],
  );
  const cancel = useCallback(() => setOptions(null), []);
  const confirm = useCallback(() => {
    const action = options?.onConfirm;
    setOptions(null);
    action?.();
  }, [options]);

  return (
    <ConfirmationContext.Provider value={requestConfirmation}>
      {children}
      {options ? (
        <ConfirmationDialog
          onCancel={cancel}
          onConfirm={confirm}
          options={options}
        />
      ) : null}
    </ConfirmationContext.Provider>
  );
};

export const useConfirmation = (): RequestConfirmation => {
  const requestConfirmation = useContext(ConfirmationContext);
  if (!requestConfirmation) {
    throw new Error('useConfirmation must be used inside ConfirmationProvider.');
  }
  return requestConfirmation;
};

const styles = StyleSheet.create({
  overlay: {
    alignItems: 'center',
    backgroundColor: color.textQuaternary,
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  dialog: {
    ...glass.float,
    borderColor: color.borderDefault,
    borderRadius: 16,
    borderWidth: 1,
    maxWidth: 356,
    paddingHorizontal: 18,
    paddingVertical: 16,
    ...shadow.float,
    width: '100%',
  },
  title: {
    color: color.textPrimary,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  message: {
    color: color.textSecondary,
    fontSize: 12.5,
    lineHeight: 19,
    marginTop: 7,
  },
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'flex-end',
    marginTop: 16,
  },
});
