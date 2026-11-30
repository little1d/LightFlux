import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { inputAccentProps } from '../../config/input';
import { Translation } from '../../content';
import { color, shadow } from '../../theme';

interface TaskComposerProps {
  dateKey: string;
  focusRequestId?: number;
  labels: Pick<Translation, 'addTask' | 'inputPlaceholder'>;
  onCreate: (title: string, dateKey: string) => void;
}

/**
 * The "add a task" field for the Today screen.
 *
 * The draft lives here rather than in the screen: it changes on every
 * keystroke, so keeping it local means typing only re-renders the composer
 * instead of the whole task list.
 */
const TaskComposer = ({
  dateKey,
  focusRequestId,
  labels,
  onCreate,
}: TaskComposerProps) => {
  const [draft, setDraft] = useState('');
  const inputRef = useRef<TextInput>(null);
  const canAdd = draft.trim().length > 0;

  useEffect(() => {
    if (!focusRequestId) {
      return undefined;
    }
    const timer = setTimeout(() => inputRef.current?.focus(), 60);
    return () => clearTimeout(timer);
  }, [focusRequestId]);

  const submit = () => {
    const title = draft.trim();
    if (!title) {
      return;
    }
    onCreate(title, dateKey);
    setDraft('');
    Keyboard.dismiss();
  };

  return (
    <View
      className="mb-5 flex-row items-center rounded-[20px] border p-[7px] pl-[17px]"
      nativeID="today-task-composer"
      style={[
        { backgroundColor: color.surfaceSolid, borderColor: color.borderSubtle },
        styles.composerShadow,
      ]}
    >
      <TextInput
        {...inputAccentProps}
        accessibilityLabel={labels.inputPlaceholder}
        className="min-h-[46px] flex-1 py-2.5 text-[15px]" style={{ color: color.textPrimary }}
        maxLength={120}
        onChangeText={setDraft}
        onSubmitEditing={submit}
        placeholder={labels.inputPlaceholder}
        placeholderTextColor={color.textTertiary}
        ref={inputRef}
        returnKeyType="done"
        submitBehavior="blurAndSubmit"
        value={draft}
      />
      <Pressable
        accessibilityLabel={labels.addTask}
        accessibilityRole="button"
        disabled={!canAdd}
        onPress={submit}
        style={({ pressed }) => [
          {
            alignItems: 'center', justifyContent: 'center', backgroundColor: canAdd ? color.accent : color.accentMuted,
            borderRadius: 15,
            flexDirection: 'row',
            height: 44,
            marginLeft: 10,
            paddingHorizontal: 14,
          },
          pressed && canAdd && styles.addButtonPressed,
        ]}
      >
        <Text className="mr-1 text-[17px] font-medium" style={{ color: color.textOnAccent }}>＋</Text>
        <Text className="text-[13px] font-semibold" style={{ color: color.textOnAccent }}>
          {labels.addTask}
        </Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  addButtonPressed: {
    backgroundColor: color.accentHover,
    transform: [{ scale: 0.98 }],
  },
  composerShadow: {
    ...shadow.card,
  },
});

export default React.memo(TaskComposer);
