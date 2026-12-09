import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { translations } from '../../../content';
import {
  exportDesktopBackup,
  importDesktopBackup,
} from '../../../services/desktopRuntime';
import { useDesktopStore } from '../../../store/desktopStore';
import { selectExpiredTrashIds, trashRetentionMs } from '../../../store/todoDomain';
import { exportAppStateBackup, restoreAppStateBackup } from '../../../store/todoLifecycle';
import { useTodoStore } from '../../../store/todoStore';
import {
  TRASH_RETENTION_DAY_OPTIONS,
  TrashRetentionDays,
} from '../../../types/todo';
import { color } from '../../../theme';
import Button from '../../ui/Button';
import { useConfirmation } from '../../ui/ConfirmationProvider';
import { useToast } from '../../ui/ToastProvider';
import { SettingsSection } from '../SettingsSection';
import { SettingOption, SettingRow, SettingSelect } from '../SettingsControls';
import styles from '../styles';
import type { SettingsPageProps } from '../settingsPages';

type RetentionValue = 'never' | `${(typeof TRASH_RETENTION_DAY_OPTIONS)[number]}`;

/**
 * Data: statistics entry, trash retention, and — on the desktop build — export
 * and restore of a full local backup.
 */
const DataPage = ({
  compact,
  controlWidth,
  language,
  onOpenStatistics,
  stacked,
}: SettingsPageProps) => {
  const labels = translations[language];
  const desktopLabels = labels.desktop.settings;
  const [focusedRow, setFocusedRow] = useState<string | null>(null);
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const isDesktop = useDesktopStore((state) => state.environment.isDesktop);
  const trashRetentionDays = useTodoStore((state) => state.trashRetentionDays);
  const setTrashRetentionDays = useTodoStore(
    (state) => state.setTrashRetentionDays,
  );
  const requestConfirmation = useConfirmation();
  const notify = useToast();
  const focus = (row: string) => (focused: boolean) =>
    setFocusedRow(focused ? row : null);

  const retentionOptions: SettingOption<RetentionValue>[] = [
    ...TRASH_RETENTION_DAY_OPTIONS.map((days) => ({
      label: labels.settings.trashRetentionDays(days),
      value: String(days) as RetentionValue,
    })),
    { label: labels.settings.trashRetentionNever, value: 'never' },
  ];
  const selectRetention = (value: RetentionValue) => {
    const days: TrashRetentionDays =
      value === 'never' ? null : (Number(value) as TrashRetentionDays);
    if (days === trashRetentionDays) return;
    // Shortening the window deletes items immediately, so say so first.
    const store = useTodoStore.getState();
    const expired =
      days === null
        ? 0
        : selectExpiredTrashIds(
            store.allTodos,
            Date.now(),
            trashRetentionMs(days),
          ).size +
          selectExpiredTrashIds(
            store.allMilestones,
            Date.now(),
            trashRetentionMs(days),
          ).size;
    if (expired === 0) {
      setTrashRetentionDays(days);
      return;
    }
    requestConfirmation({
      cancelText: labels.cancel,
      confirmText: labels.settings.trashRetentionShrinkConfirm,
      message: labels.settings.trashRetentionShrinkMessage(expired),
      onConfirm: () => setTrashRetentionDays(days),
      title: labels.settings.trashRetentionShrinkTitle,
    });
  };
  const handleExportBackup = async () => {
    setBackupBusy(true);
    try {
      const content = await exportAppStateBackup();
      const path = await exportDesktopBackup(content);
      if (path) {
        notify(desktopLabels.backupExported);
      }
    } catch (error) {
      console.warn('Unable to export LightFlux backup.', error);
      notify(desktopLabels.backupFailed, 'error');
    } finally {
      setBackupBusy(false);
    }
  };
  const handleImportBackup = async () => {
    setBackupBusy(true);
    try {
      const content = await importDesktopBackup();
      if (!content) {
        return;
      }
      requestConfirmation({
        cancelText: labels.cancel,
        confirmText: desktopLabels.restoreBackupConfirm,
        message: desktopLabels.restoreBackupMessage,
        onConfirm: () => {
          setBackupBusy(true);
          void restoreAppStateBackup(content)
            .then(() => notify(desktopLabels.backupRestored))
            .catch((error) => {
              console.warn('Unable to restore LightFlux backup.', error);
              notify(desktopLabels.backupFailed, 'error');
            })
            .finally(() => setBackupBusy(false));
        },
        title: desktopLabels.restoreBackupTitle,
      });
    } catch (error) {
      console.warn('Unable to read LightFlux backup.', error);
      notify(desktopLabels.backupFailed, 'error');
    } finally {
      setBackupBusy(false);
    }
  };

  return (
    <>
      <SettingsSection compact={compact}>
        <Pressable
          accessibilityRole="button"
          onBlur={() => setFocusedRow(null)}
          onFocus={() => setFocusedRow('statistics')}
          onHoverIn={() => setHoveredRow('statistics')}
          onHoverOut={() => setHoveredRow(null)}
          onPress={onOpenStatistics}
          style={({ pressed }) => [
            styles.linkRow,
            compact && styles.linkRowCompact,
            hoveredRow === 'statistics' && styles.linkRowHovered,
            focusedRow === 'statistics' && styles.settingRowFocused,
            pressed && styles.linkRowPressed,
          ]}
        >
          <View style={[styles.linkIcon, compact && styles.linkIconCompact]}>
            <Ionicons
              color={color.accentText}
              name="stats-chart"
              size={compact ? 17 : 19}
            />
          </View>
          <View style={styles.linkCopy}>
            <Text
              style={[
                styles.settingTitle,
                compact && styles.settingTitleCompact,
              ]}
            >
              {labels.settings.statisticsTitle}
            </Text>
          </View>
          <Ionicons
            color={color.textTertiary}
            name="chevron-forward"
            size={17}
          />
        </Pressable>
        <SettingRow
          compact={compact}
          description={labels.settings.trashRetentionDescription}
          focused={focusedRow === 'trash-retention'}
          stacked={stacked}
          title={labels.settings.trashRetentionTitle}
        >
          <SettingSelect
            closeLabel={labels.cancel}
            compact={compact}
            onFocusChange={focus('trash-retention')}
            onSelect={selectRetention}
            options={retentionOptions}
            value={
              trashRetentionDays === null
                ? 'never'
                : (String(trashRetentionDays) as RetentionValue)
            }
            width={controlWidth}
          />
        </SettingRow>
      </SettingsSection>

      {isDesktop ? (
        <SettingsSection compact={compact}>
          <SettingRow
            compact={compact}
            description={desktopLabels.dataBackupDescription}
            focused={focusedRow === 'data-backup'}
            stacked={stacked}
            title={desktopLabels.dataBackup}
          >
            <View style={styles.backupActions}>
              <Button
                disabled={backupBusy}
                label={desktopLabels.exportBackup}
                onFocusChange={focus('data-backup')}
                onPress={() => void handleExportBackup()}
                size="small"
                variant="secondary"
              />
              <Button
                disabled={backupBusy}
                label={desktopLabels.importBackup}
                onFocusChange={focus('data-backup')}
                onPress={() => void handleImportBackup()}
                size="small"
                variant="secondary"
              />
            </View>
          </SettingRow>
        </SettingsSection>
      ) : null}
    </>
  );
};

export default DataPage;
