import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import { Keyboard, StyleSheet, Text, TextInput, View } from 'react-native';

import { inputAccentProps } from '../../config/input';
import { translations } from '../../content';
import { useTodoStore } from '../../store/todoStore';
import { color } from '../../theme';
import Button from '../ui/Button';
import MenuItem from '../ui/MenuItem';
import MenuSurface from '../ui/MenuSurface';
import { ProjectMenuPosition } from './useProjectContextMenu';

type EditMode = 'before' | 'after' | 'rename' | null;

interface ProjectActionMenuProps {
  canDelete: boolean;
  projectName: string;
  onAdd: (name: string, position: 'before' | 'after') => void;
  onClose: () => void;
  onDelete: () => void;
  onRename: (name: string) => void;
  position?: ProjectMenuPosition;
}

const MENU_WIDTH = 228;

/**
 * Project actions on a card surface: rename, add a neighbouring project, or
 * delete. Renaming and adding swap the menu for a small form in place, so the
 * surface never grows into a dialog.
 */
const ProjectActionMenu = ({
  canDelete,
  projectName,
  onAdd,
  onClose,
  onDelete,
  onRename,
  position,
}: ProjectActionMenuProps) => {
  const language = useTodoStore((state) => state.language);
  const labels = translations[language];
  const [mode, setMode] = useState<EditMode>(null);
  const [draft, setDraft] = useState('');

  const beginEdit = (nextMode: Exclude<EditMode, null>) => {
    setMode(nextMode);
    setDraft(nextMode === 'rename' ? projectName : '');
  };

  const submit = () => {
    const name = draft.trim();
    if (!name || !mode) {
      return;
    }

    if (mode === 'rename') {
      onRename(name);
    } else {
      onAdd(name, mode);
    }
    Keyboard.dismiss();
    onClose();
  };

  const editorTitle =
    mode === 'rename'
      ? labels.projects.renameProject
      : mode === 'before'
        ? labels.projects.addProjectAbove
        : labels.projects.addProjectBelow;

  return (
    <MenuSurface
      closeLabel={labels.cancel}
      estimatedHeight={mode ? 158 : canDelete ? 196 : 150}
      onClose={onClose}
      onEscape={
        mode
          ? () => {
              setMode(null);
              return true;
            }
          : undefined
      }
      position={position}
      width={MENU_WIDTH}
    >
      {mode ? (
        <View style={styles.editor}>
          <Text style={styles.editorLabel}>{editorTitle}</Text>
          <TextInput
            {...inputAccentProps}
            accessibilityLabel={labels.projects.projectPlaceholder}
            autoFocus
            maxLength={80}
            onChangeText={setDraft}
            onSubmitEditing={submit}
            placeholder={labels.projects.projectPlaceholder}
            placeholderTextColor={color.textTertiary}
            returnKeyType="done"
            style={styles.input}
            value={draft}
          />
          <View style={styles.editorActions}>
            <Button
              label={labels.cancel}
              onPress={() => setMode(null)}
              size="small"
              variant="ghost"
            />
            <Button
              disabled={!draft.trim()}
              label={
                mode === 'rename'
                  ? labels.projects.confirmRename
                  : labels.projects.confirmAdd
              }
              onPress={submit}
              size="small"
            />
          </View>
        </View>
      ) : (
        <>
          <MenuItem
            icon={
              <Ionicons
                color={color.textTertiary}
                name="pencil-outline"
                size={15}
              />
            }
            label={labels.projects.renameProject}
            onPress={() => beginEdit('rename')}
          />
          <MenuItem
            icon={
              <Ionicons
                color={color.textTertiary}
                name="arrow-up-outline"
                size={15}
              />
            }
            label={labels.projects.addProjectAbove}
            onPress={() => beginEdit('before')}
          />
          <MenuItem
            icon={
              <Ionicons
                color={color.textTertiary}
                name="arrow-down-outline"
                size={15}
              />
            }
            label={labels.projects.addProjectBelow}
            onPress={() => beginEdit('after')}
          />
          {canDelete ? (
            <>
              <View style={styles.divider} />
              <MenuItem
                danger
                icon={
                  <Ionicons
                    color={color.dangerText}
                    name="trash-outline"
                    size={15}
                  />
                }
                label={labels.projects.deleteProject}
                onPress={onDelete}
              />
            </>
          ) : null}
        </>
      )}
    </MenuSurface>
  );
};

const styles = StyleSheet.create({
  editor: {
    paddingBottom: 6,
    paddingHorizontal: 8,
    paddingTop: 8,
  },
  editorLabel: {
    color: color.textTertiary,
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 8,
    marginLeft: 2,
  },
  input: {
    backgroundColor: color.surfaceSunken,
    borderColor: color.accentBorder,
    borderRadius: 9,
    borderWidth: 1,
    color: color.textPrimary,
    fontSize: 13,
    height: 34,
    paddingHorizontal: 10,
    paddingVertical: 0,
  },
  editorActions: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'flex-end',
    marginTop: 10,
  },
  divider: {
    backgroundColor: color.borderSubtle,
    height: 1,
    marginHorizontal: 8,
    marginVertical: 4,
  },
});

export default ProjectActionMenu;
