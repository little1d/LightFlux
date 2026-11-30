import Ionicons from '@expo/vector-icons/Ionicons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { translations } from '../../content';
import { useDesktopStore } from '../../store/desktopStore';
import { Language } from '../../types/todo';
import ActionButton from '../ui/ActionButton';
import MenuSurface, {
  MenuSurfacePosition,
} from '../ui/MenuSurface';
import { color } from '../../theme';

interface DesktopUpdateMenuProps {
  language: Language;
  onClose: () => void;
  onRelaunch: () => Promise<void>;
  position?: MenuSurfacePosition;
}

const DesktopUpdateMenu = ({
  language,
  onClose,
  onRelaunch,
  position,
}: DesktopUpdateMenuProps) => {
  const {
    currentVersion,
    downloadUpdate,
    skipUpdateVersion,
    updateError,
    updateInfo,
    updateProgress,
    updateStatus,
  } = useDesktopStore(
    useShallow((state) => ({
      currentVersion: state.environment.currentVersion,
      downloadUpdate: state.downloadUpdate,
      skipUpdateVersion: state.skipUpdateVersion,
      updateError: state.updateError,
      updateInfo: state.updateInfo,
      updateProgress: state.updateProgress,
      updateStatus: state.updateStatus,
    })),
  );
  const labels = translations[language].desktop.updateMenu;
  const required = updateInfo?.required === true;
  const version = updateInfo?.version ?? '';
  const progress =
    updateProgress === null ? null : Math.round(updateProgress * 100);
  const title =
    updateStatus === 'ready'
      ? labels.ready
      : updateStatus === 'downloading'
        ? labels.downloading
        : updateStatus === 'error'
          ? labels.failed
          : labels.available(version);

  return (
    <MenuSurface
      closeLabel={labels.close}
      estimatedHeight={300}
      onClose={required ? () => undefined : onClose}
      position={position}
      width={330}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.icon}>
            <Ionicons
              color={color.accentText}
              name={
                updateStatus === 'ready'
                  ? 'checkmark'
                  : updateStatus === 'error'
                    ? 'alert'
                    : 'sparkles'
              }
              size={18}
            />
          </View>
          <View style={styles.heading}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.meta}>
              {required ? labels.required : labels.currentVersion(currentVersion)}
            </Text>
          </View>
        </View>

        {updateStatus === 'error' ? (
          <Text style={styles.error} numberOfLines={3}>
            {updateError || labels.tryAgain}
          </Text>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.bodyScroll}
          >
            <Text style={styles.body}>
              {updateInfo?.body || labels.fallbackBody}
            </Text>
          </ScrollView>
        )}

        {updateStatus === 'downloading' ? (
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${progress ?? 18}%` },
              ]}
            />
          </View>
        ) : null}

        <View style={styles.actions}>
          {!required && updateStatus !== 'ready' ? (
            <ActionButton
              label={labels.later}
              onPress={onClose}
              size="small"
              variant="ghost"
            />
          ) : null}
          {!required &&
          (updateStatus === 'available' || updateStatus === 'error') ? (
            <ActionButton
              label={labels.skip}
              onPress={() => {
                void skipUpdateVersion(version);
                onClose();
              }}
              size="small"
              variant="ghost"
            />
          ) : null}
          {updateStatus === 'available' || updateStatus === 'error' ? (
            <ActionButton
              label={labels.download}
              onPress={() => void downloadUpdate()}
              size="small"
            />
          ) : null}
          {updateStatus === 'downloading' ? (
            <Text style={styles.progressText}>
              {progress === null ? labels.downloadingProgress : `${progress}%`}
            </Text>
          ) : null}
          {updateStatus === 'ready' ? (
            <ActionButton
              label={labels.restart}
              onPress={() => void onRelaunch()}
              size="small"
            />
          ) : null}
        </View>
      </View>
    </MenuSurface>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: 10,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  icon: {
    alignItems: 'center',
    backgroundColor: color.accentSoftHover,
    borderRadius: 11,
    height: 38,
    justifyContent: 'center',
    marginRight: 11,
    width: 38,
  },
  heading: {
    flex: 1,
  },
  title: {
    color: color.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  meta: {
    color: color.textTertiary,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 4,
  },
  body: {
    color: color.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  bodyScroll: {
    borderTopColor: color.borderDefault,
    borderTopWidth: 1,
    marginTop: 12,
    maxHeight: 116,
    paddingTop: 11,
  },
  error: {
    backgroundColor: color.dangerSoft,
    borderRadius: 9,
    color: color.dangerText,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 12,
    padding: 10,
  },
  progressTrack: {
    backgroundColor: color.accentSoftHover,
    borderRadius: 3,
    height: 6,
    marginTop: 13,
    overflow: 'hidden',
  },
  progressFill: {
    backgroundColor: color.accent,
    borderRadius: 3,
    height: 6,
    minWidth: 8,
  },
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 14,
  },
  progressText: {
    color: color.accentText,
    fontSize: 11,
    fontWeight: '600',
  },
});

export default DesktopUpdateMenu;
