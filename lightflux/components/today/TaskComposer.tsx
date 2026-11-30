import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { inputAccentProps } from '../../config/input';
import { Translation } from '../../content';
import { color, shadow } from '../../theme';
import Button from '../ui/Button';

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
        { backgroundColor: color.surfaceCard, borderColor: color.borderSubtle },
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
      <View style={styles.addButton}>
        <Button
          disabled={!canAdd}
          icon="add"
          label={labels.addTask}
          onPress={submit}
          size="large"
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  addButton: {
    marginLeft: 10,
  },
  composerShadow: {
    ...shadow.card,
  },
});

export default React.memo(TaskComposer);
