import { useState } from 'react';
import { Text, View } from 'react-native';

import { translations } from '../../../content';
import { handleLocalRequest } from '../../../services/localApiBridge';
import { LocalMutation } from '../../../services/localWorkspace';
import { useTodoStore } from '../../../store/todoStore';
import Button from '../../ui/Button';
import { useConfirmation } from '../../ui/ConfirmationProvider';
import { useToast } from '../../ui/ToastProvider';
import { SettingsSection } from '../SettingsSection';
import { SettingRow } from '../SettingsControls';
import styles from '../styles';
import type { SettingsPageProps } from '../settingsPages';

/**
 * CLI access: the recent mutations made through the loopback API. Only the
 * latest one can be undone, which the confirmation spells out.
 */
const CliPage = ({ compact, language }: SettingsPageProps) => {
  const labels = translations[language];
  const desktopLabels = labels.desktop.settings;
  const mutations = useTodoStore((state) => state.localAutomation?.mutations);
  const activity = [...(mutations ?? [])].reverse();
  const [activityBusy, setActivityBusy] = useState(false);
  const confirm = useConfirmation();
  const notify = useToast();

  const handleUndoMutation = (mutation: LocalMutation) => {
    confirm({
      cancelText: labels.cancel,
      confirmText: desktopLabels.undoMutation,
      message: desktopLabels.undoMutationMessage,
      onConfirm: () => {
        setActivityBusy(true);
        void handleLocalRequest({
          method: 'POST',
          path: `/api/v1/mutations/${mutation.id}/undo`,
        })
          .then(() => notify(desktopLabels.mutationUndone))
          .catch((error) => {
            console.warn('Unable to undo CLI mutation.', error);
            notify(desktopLabels.backupFailed, 'error');
          })
          .finally(() => setActivityBusy(false));
      },
      title: desktopLabels.undoMutationTitle,
    });
  };

  return (
    <SettingsSection compact={compact}>
      <SettingRow
        compact={compact}
        description={
          activity.length === 0 ? desktopLabels.cliActivityEmpty : undefined
        }
        focused={false}
        stacked
        title={desktopLabels.cliActivity}
      >
        <View style={styles.activityList}>
          {activity.slice(0, 5).map((mutation, index) => (
            <View key={mutation.id} style={styles.activityRow}>
              <View style={styles.activityCopy}>
                <Text style={styles.activityAction}>{mutation.action}</Text>
                <Text style={styles.activityMeta}>
                  {new Date(mutation.createdAt).toLocaleString()}
                  {` · ${mutation.actorId.slice(0, 8)}`}
                  {mutation.undoneAt
                    ? ` · ${desktopLabels.mutationUndone}`
                    : ''}
                </Text>
              </View>
              {index === 0 && !mutation.undoneAt ? (
                <Button
                  disabled={activityBusy}
                  label={desktopLabels.undoMutation}
                  onPress={() => handleUndoMutation(mutation)}
                  size="small"
                  variant="secondary"
                />
              ) : null}
            </View>
          ))}
        </View>
      </SettingRow>
    </SettingsSection>
  );
};

export default CliPage;
