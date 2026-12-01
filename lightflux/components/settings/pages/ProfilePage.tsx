import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { translations } from '../../../content';
import {
  AvatarImageFailure,
  pickAvatarFile,
  processAvatarImage,
} from '../../../services/avatarImage';
import { useTodoStore } from '../../../store/todoStore';
import { color } from '../../../theme';
import Avatar from '../../ui/Avatar';
import Button from '../../ui/Button';
import { useToast } from '../../ui/ToastProvider';
import { SettingsSection } from '../SettingsSection';
import type { SettingsPageProps } from '../settingsPages';

/**
 * Avatar settings: a pixel pattern from the profile seed by default, which the
 * user can reshuffle or replace with a photo. Photos are cropped and shrunk on
 * the device before they reach the store.
 */
const ProfilePage = ({ compact, language }: SettingsPageProps) => {
  const labels = translations[language].settings;
  const hasImage = useTodoStore((state) => state.profile.avatarImage !== null);
  const shuffleAvatar = useTodoStore((state) => state.shuffleAvatar);
  const setAvatarImage = useTodoStore((state) => state.setAvatarImage);
  const notify = useToast();
  const [busy, setBusy] = useState(false);

  const upload = async () => {
    const file = await pickAvatarFile();
    if (!file) return;
    setBusy(true);
    try {
      setAvatarImage(await processAvatarImage(file));
      notify(labels.avatarUpdated);
    } catch (error) {
      const reason =
        error instanceof AvatarImageFailure ? error.reason : 'unreadable';
      notify(labels.avatarErrors[reason], 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsSection compact={compact}>
      <View style={[styles.row, compact && styles.rowCompact]}>
        <Avatar size={compact ? 48 : 64} />
        <View style={styles.copy}>
          <Text style={styles.title}>{labels.avatarTitle}</Text>
          <Text style={styles.description}>
            {hasImage
              ? labels.avatarPhotoDescription
              : labels.avatarDescription}
          </Text>
        </View>
      </View>
      <View style={[styles.actions, compact && styles.rowCompact]}>
        {hasImage ? (
          <Button
            icon="trash-outline"
            label={labels.avatarRemove}
            onPress={() => setAvatarImage(null)}
            size="small"
            variant="ghost"
          />
        ) : (
          <Button
            icon="shuffle"
            label={labels.avatarShuffle}
            onPress={shuffleAvatar}
            size="small"
            variant="secondary"
          />
        )}
        <Button
          icon="image-outline"
          label={labels.avatarUpload}
          loading={busy}
          onPress={() => void upload()}
          size="small"
          variant="secondary"
        />
      </View>
    </SettingsSection>
  );
};

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  rowCompact: {
    paddingHorizontal: 14,
  },
  copy: {
    flex: 1,
    marginLeft: 16,
  },
  title: {
    color: color.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  description: {
    color: color.textTertiary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 3,
  },
  actions: {
    columnGap: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingBottom: 18,
    paddingHorizontal: 18,
    paddingTop: 14,
    rowGap: 8,
  },
});

export default ProfilePage;
