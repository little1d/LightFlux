import { Text, View } from 'react-native';

import {
  formatShortcutKeys,
  isMacPlatform,
  SHORTCUT_GROUPS,
  SHORTCUTS,
} from '../../../config/shortcuts';
import { translations } from '../../../content';
import { useDesktopStore } from '../../../store/desktopStore';
import styles from '../styles';
import { SettingsSection } from '../SettingsSection';
import type { SettingsPageProps } from '../settingsPages';

/**
 * Shortcuts: every key the app listens for, grouped by where it applies. The
 * list comes from `config/shortcuts.ts`, so this page never drifts from the
 * handlers.
 */
const ShortcutsPage = ({ compact, language }: SettingsPageProps) => {
  const labels = translations[language].settings;
  const isDesktop = useDesktopStore((state) => state.environment.isDesktop);
  const isMacos = useDesktopStore((state) => state.environment.isMacos);
  const isMac = isDesktop
    ? isMacos
    : typeof navigator === 'undefined'
      ? false
      : isMacPlatform(navigator.userAgent);

  return (
    <>
      <Text style={styles.shortcutsIntro}>{labels.shortcutsDescription}</Text>
      {SHORTCUT_GROUPS.map((group) => {
        const shortcuts = SHORTCUTS.filter((entry) => entry.group === group);
        if (shortcuts.length === 0) return null;
        return (
          <SettingsSection
            compact={compact}
            key={group}
            title={labels.shortcutGroups[group]}
          >
            {shortcuts.map((shortcut) => (
              <View
                key={shortcut.id}
                style={[
                  styles.shortcutRow,
                  compact && styles.shortcutRowCompact,
                ]}
              >
                <Text
                  style={[
                    styles.shortcutLabel,
                    compact && styles.shortcutLabelCompact,
                  ]}
                >
                  {labels.shortcutLabels[shortcut.id]}
                </Text>
                <View style={styles.shortcutKeys}>
                  {formatShortcutKeys(shortcut.keys, isMac).map(
                    (key, index) => (
                      <View key={`${shortcut.id}-${index}`} style={styles.keycap}>
                        <Text style={styles.keycapText}>{key}</Text>
                      </View>
                    ),
                  )}
                </View>
              </View>
            ))}
          </SettingsSection>
        );
      })}
    </>
  );
};

export default ShortcutsPage;
