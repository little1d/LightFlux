import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { translations } from '../../../content';
import { DesktopPreferences } from '../../../services/desktopRuntime';
import { flushChatState } from '../../../store/chatStore';
import { useDesktopStore } from '../../../store/desktopStore';
import { flushAppState } from '../../../store/todoLifecycle';
import { color } from '../../../theme';
import Button from '../../ui/Button';
import { useToast } from '../../ui/ToastProvider';
import { SettingsSection } from '../SettingsSection';
import {
  SettingOption,
  SettingRow,
  SettingSelect,
  SettingToggle,
} from '../SettingsControls';
import styles from '../styles';
import type { SettingsPageProps } from '../settingsPages';

/**
 * Update channel: version, check / download / restart, background download and
 * where the reminder appears. Data is flushed before an update relaunch.
 */
const UpdatesPage = ({ compact, controlWidth, language, stacked }: SettingsPageProps) => {
  const desktopLabels = translations[language].desktop.settings;
  const [focusedRow, setFocusedRow] = useState<string | null>(null);
  const notify = useToast();
  const {
    checkForUpdates,
    downloadUpdate,
    environment,
    preferences,
    relaunchForUpdate,
    setPreferences,
    updateError,
    updateInfo,
    updateProgress,
    updateStatus,
    upToDate,
  } = useDesktopStore();
  const focus = (row: string) => (focused: boolean) =>
    setFocusedRow(focused ? row : null);
  const updatePreferences = (changes: Partial<DesktopPreferences>) => {
    void setPreferences(changes);
  };

  const handleVersionAction = () => {
    if (updateStatus === 'ready') {
      void flushAppState()
        .then(flushChatState)
        .then(relaunchForUpdate)
        .catch((error) => {
          console.warn('Unable to flush data before relaunch.', error);
          notify(desktopLabels.backupFailed, 'error');
        });
      return;
    }
    if (updateInfo) {
      void downloadUpdate();
      return;
    }
    void checkForUpdates(true);
  };

  const reminderOptions: SettingOption<
    DesktopPreferences['updateReminder']
  >[] = [
    {
      label: desktopLabels.updateReminderOptions.sidebarAndToast,
      value: 'sidebar-and-toast',
    },
    {
      label: desktopLabels.updateReminderOptions.sidebar,
      value: 'sidebar',
    },
    {
      label: desktopLabels.updateReminderOptions.settingsOnly,
      value: 'settings-only',
    },
  ];
  const updateStateLabel =
    updateStatus === 'checking'
      ? desktopLabels.updateChecking
      : updateStatus === 'downloading'
        ? desktopLabels.updateDownloading(
            Math.round((updateProgress ?? 0) * 100),
          )
        : updateStatus === 'ready'
          ? desktopLabels.updateReady
          : updateInfo
            ? desktopLabels.updateAvailable(updateInfo.version)
            : upToDate
              ? desktopLabels.updateCurrent
              : environment.updaterConfigured
                ? desktopLabels.updateCheckedAtLaunch
                : desktopLabels.updateSigningRequired;

  return (
    <>
      {updateInfo || updateStatus === 'error' ? (
        <View
          style={[
            styles.updateNotice,
            updateStatus === 'error' && styles.updateNoticeError,
          ]}
        >
          <Ionicons
            color={
              updateStatus === 'error' ? color.dangerText : color.accentText
            }
            name={
              updateStatus === 'error'
                ? 'alert-circle-outline'
                : 'download-outline'
            }
            size={18}
          />
          <View style={styles.noticeCopy}>
            <Text style={styles.noticeTitle}>{updateStateLabel}</Text>
            <Text style={styles.noticeDescription}>
              {updateStatus === 'error'
                ? updateError || desktopLabels.tryAgain
                : updateInfo?.body || desktopLabels.updateFallbackBody}
            </Text>
          </View>
        </View>
      ) : null}
      <SettingsSection compact={compact}>
        <SettingRow
          compact={compact}
          description={desktopLabels.updateCheckDescription}
          focused={focusedRow === 'version'}
          stacked={stacked}
          title={desktopLabels.currentVersion}
        >
          <View style={[styles.versionControl, { width: controlWidth }]}>
            <View>
              <Text style={styles.versionText}>
                {environment.currentVersion}
              </Text>
              <Text style={styles.versionState}>{updateStateLabel}</Text>
            </View>
            <Button
              disabled={
                !environment.updaterConfigured ||
                updateStatus === 'checking' ||
                updateStatus === 'downloading'
              }
              label={
                updateStatus === 'ready'
                  ? desktopLabels.restartUpdate
                  : updateInfo
                    ? desktopLabels.downloadUpdate
                    : desktopLabels.checkNow
              }
              onFocusChange={focus('version')}
              onPress={handleVersionAction}
              size="small"
              variant={updateInfo ? 'primary' : 'secondary'}
            />
          </View>
        </SettingRow>
        <SettingRow
          compact={compact}
          description={desktopLabels.autoDownloadDescription}
          focused={focusedRow === 'auto-download'}
          stacked={stacked}
          title={desktopLabels.autoDownload}
        >
          <SettingToggle
            label={desktopLabels.autoDownload}
            onChange={(autoDownloadUpdates) =>
              updatePreferences({ autoDownloadUpdates })
            }
            onFocusChange={focus('auto-download')}
            value={preferences.autoDownloadUpdates}
          />
        </SettingRow>
        <SettingRow
          compact={compact}
          description={desktopLabels.updateReminderDescription}
          focused={focusedRow === 'update-reminder'}
          stacked={stacked}
          title={desktopLabels.updateReminder}
        >
          <SettingSelect
            closeLabel={translations[language].cancel}
            compact={compact}
            onFocusChange={focus('update-reminder')}
            onSelect={(updateReminder) => updatePreferences({ updateReminder })}
            options={reminderOptions}
            value={preferences.updateReminder}
            width={controlWidth}
          />
        </SettingRow>
      </SettingsSection>
    </>
  );
};

export default UpdatesPage;
