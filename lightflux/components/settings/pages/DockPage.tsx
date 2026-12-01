import { useState } from 'react';
import { View } from 'react-native';

import { translations } from '../../../content';
import {
  DesktopPreferences,
  DockIconStyle,
} from '../../../services/desktopRuntime';
import { useDesktopStore } from '../../../store/desktopStore';
import { DockIconOption } from '../DockIconPreview';
import { SettingsSection } from '../SettingsSection';
import { SettingOption, SettingRow, SettingSelect } from '../SettingsControls';
import styles from '../styles';
import type { SettingsPageProps } from '../settingsPages';

/**
 * macOS window behaviour: which Dock icon to show, whether the Dock is visible
 * at all, the badge, and what closing the last window does.
 */
const DockPage = ({
  compact,
  controlWidth,
  language,
  stacked,
}: SettingsPageProps) => {
  const labels = translations[language];
  const desktopLabels = labels.desktop.settings;
  const [focusedRow, setFocusedRow] = useState<string | null>(null);
  const preferences = useDesktopStore((state) => state.preferences);
  const setPreferences = useDesktopStore((state) => state.setPreferences);
  const focus = (row: string) => (focused: boolean) =>
    setFocusedRow(focused ? row : null);
  const updatePreferences = (changes: Partial<DesktopPreferences>) => {
    void setPreferences(changes);
  };

  const dockVisibilityOptions: SettingOption<
    DesktopPreferences['dockVisibility']
  >[] = [
    { label: desktopLabels.dockVisibilityOptions.always, value: 'always' },
    {
      label: desktopLabels.dockVisibilityOptions.windowOpen,
      value: 'window-open',
    },
    {
      label: desktopLabels.dockVisibilityOptions.hidden,
      value: 'hidden',
    },
  ];
  const badgeOptions: SettingOption<DesktopPreferences['dockBadge']>[] = [
    { label: desktopLabels.dockBadgeOptions.today, value: 'today' },
    { label: desktopLabels.dockBadgeOptions.overdue, value: 'overdue' },
    { label: desktopLabels.dockBadgeOptions.none, value: 'none' },
  ];
  const closeOptions: SettingOption<DesktopPreferences['closeBehavior']>[] = [
    { label: desktopLabels.closeBehaviorOptions.hide, value: 'hide' },
    { label: desktopLabels.closeBehaviorOptions.quit, value: 'quit' },
  ];
  const dockIconChoices: Array<[DockIconStyle, string]> = [
    ['flux', desktopLabels.dockIcons.flux],
    ['paper', desktopLabels.dockIcons.paper],
    ['graphite', desktopLabels.dockIcons.graphite],
  ];

  return (
    <SettingsSection compact={compact}>
      <SettingRow
        compact={compact}
        description={desktopLabels.dockIconDescription}
        focused={focusedRow === 'dock-icon'}
        stacked
        title={desktopLabels.dockIcon}
      >
        <View style={styles.dockIconOptions}>
          {dockIconChoices.map(([style, label]) => (
            <DockIconOption
              key={style}
              label={label}
              onFocusChange={focus('dock-icon')}
              onSelect={(dockIcon) => updatePreferences({ dockIcon })}
              selected={preferences.dockIcon === style}
              style={style}
            />
          ))}
        </View>
      </SettingRow>
      <SettingRow
        compact={compact}
        description={desktopLabels.dockVisibilityDescription}
        focused={focusedRow === 'dock-visibility'}
        stacked={stacked}
        title={desktopLabels.dockVisibility}
      >
        <SettingSelect
          closeLabel={labels.cancel}
          compact={compact}
          onFocusChange={focus('dock-visibility')}
          onSelect={(dockVisibility) => updatePreferences({ dockVisibility })}
          options={dockVisibilityOptions}
          value={preferences.dockVisibility}
          width={controlWidth}
        />
      </SettingRow>
      <SettingRow
        compact={compact}
        description={desktopLabels.dockBadgeDescription}
        focused={focusedRow === 'dock-badge'}
        stacked={stacked}
        title={desktopLabels.dockBadge}
      >
        <SettingSelect
          closeLabel={labels.cancel}
          compact={compact}
          onFocusChange={focus('dock-badge')}
          onSelect={(dockBadge) => updatePreferences({ dockBadge })}
          options={badgeOptions}
          value={preferences.dockBadge}
          width={controlWidth}
        />
      </SettingRow>
      <SettingRow
        compact={compact}
        description={desktopLabels.closeBehaviorDescription}
        focused={focusedRow === 'close-behavior'}
        stacked={stacked}
        title={desktopLabels.closeBehavior}
      >
        <SettingSelect
          closeLabel={labels.cancel}
          compact={compact}
          onFocusChange={focus('close-behavior')}
          onSelect={(closeBehavior) => updatePreferences({ closeBehavior })}
          options={closeOptions}
          value={preferences.closeBehavior}
          width={controlWidth}
        />
      </SettingRow>
    </SettingsSection>
  );
};

export default DockPage;
