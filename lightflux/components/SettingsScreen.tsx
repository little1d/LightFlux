import Ionicons from '@expo/vector-icons/Ionicons';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  type DimensionValue,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { translations } from '../content';
import { selectExpiredTrashIds, trashRetentionMs } from '../store/todoDomain';
import { useTodoStore } from '../store/todoStore';
import {
  Language,
  TRASH_RETENTION_DAY_OPTIONS,
  TrashRetentionDays,
} from '../types/todo';
import {
  OPTIONAL_NAVIGATION_ITEM_IDS,
  OptionalNavigationItemId,
} from '../types/todo';
import DesktopSettingsSections from './settings/DesktopSettingsSections';
import ProfileSection from './settings/ProfileSection';
import {
  SettingOption,
  SettingRow,
  SettingSelect,
} from './settings/SettingsControls';
import sharedStyles from './settings/styles';
import { useConfirmation } from './ui/ConfirmationProvider';
import IconButton from './ui/IconButton';
import { color, setAppearance, useAppearance } from '../theme';
import type { Appearance } from '../theme';

type RetentionValue = 'never' | `${(typeof TRASH_RETENTION_DAY_OPTIONS)[number]}`;

const SettingsScreen = ({
  hiddenNavigationItems,
  onNavigationVisibilityChange,
  onClose,
  onOpenStatistics,
}: {
  hiddenNavigationItems: OptionalNavigationItemId[];
  onNavigationVisibilityChange: (
    id: OptionalNavigationItemId,
    visible: boolean,
  ) => void;
  onClose?: () => void;
  onOpenStatistics: () => void;
}) => {
  const { width } = useWindowDimensions();
  const contentWidth = onClose ? Math.min(width, 420) : width;
  const compact = contentWidth < 520;
  const stacked = contentWidth >= 520 && contentWidth < 640;
  const controlWidth: DimensionValue = compact
    ? 148
    : stacked
      ? '100%'
      : 280;
  const [focusedRow, setFocusedRow] = useState<string | null>(null);
  const appearance = useAppearance();
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);
  const language = useTodoStore((state) => state.language);
  const setLanguage = useTodoStore((state) => state.setLanguage);
  const trashRetentionDays = useTodoStore((state) => state.trashRetentionDays);
  const setTrashRetentionDays = useTodoStore(
    (state) => state.setTrashRetentionDays,
  );
  const requestConfirmation = useConfirmation();
  const labels = translations[language];
  const appearanceOptions: { label: string; value: Appearance }[] = [
    { label: labels.settings.appearanceSystem, value: 'system' },
    { label: labels.settings.appearanceLight, value: 'light' },
    { label: labels.settings.appearanceDark, value: 'dark' },
  ];
  const desktopLabels = labels.desktop.settings;
  const languageOptions: SettingOption<Language>[] = [
    { label: labels.settings.chinese, value: 'zh' },
    { label: labels.settings.english, value: 'en' },
  ];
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
        : selectExpiredTrashIds(store.allTodos, Date.now(), trashRetentionMs(days)).size +
          selectExpiredTrashIds(store.allMilestones, Date.now(), trashRetentionMs(days)).size;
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
  return (
    <View style={sharedStyles.screen}>
      <ExpoStatusBar style="auto" />
      <SafeAreaView style={sharedStyles.safeArea}>
        <ScrollView
          contentContainerStyle={[
            sharedStyles.content,
            compact && sharedStyles.contentCompact,
          ]}
          showsVerticalScrollIndicator={false}
          style={sharedStyles.scroll}
        >
          <View
            style={[
              sharedStyles.header,
              compact && sharedStyles.headerCompact,
              compact && onClose && sharedStyles.headerWithAction,
            ]}
          >
            <Text style={[sharedStyles.title, compact && sharedStyles.titleCompact]}>
              {labels.settings.title}
            </Text>
            {compact && onClose ? (
              <IconButton
                icon="close"
                label={labels.cancel}
                onPress={onClose}
                showTooltip={false}
                size="small"
                variant="transparent"
              />
            ) : null}
          </View>

          <ProfileSection compact={compact} labels={labels.settings} />

          <View style={[sharedStyles.section, compact && sharedStyles.sectionCompact]}>
            <Text
              style={[
                sharedStyles.sectionTitle,
                compact && sharedStyles.sectionTitleCompact,
              ]}
            >
              {desktopLabels.general}
            </Text>
            <View
              style={[
                sharedStyles.sectionCard,
                compact && sharedStyles.sectionCardCompact,
              ]}
            >
              <SettingRow
                compact={compact}
                focused={focusedRow === 'language'}
                stacked={stacked}
                title={labels.settings.languageTitle}
              >
                <SettingSelect
                  closeLabel={labels.cancel}
                  compact={compact}
                  onFocusChange={(focused) =>
                    setFocusedRow(focused ? 'language' : null)
                  }
                  onSelect={setLanguage}
                  options={languageOptions}
                  value={language}
                  width={controlWidth}
                />
              </SettingRow>
              <SettingRow
                compact={compact}
                focused={focusedRow === 'appearance'}
                stacked={stacked}
                title={labels.settings.appearanceTitle}
              >
                <SettingSelect
                  closeLabel={labels.cancel}
                  compact={compact}
                  onFocusChange={(focused) =>
                    setFocusedRow(focused ? 'appearance' : null)
                  }
                  onSelect={setAppearance}
                  options={appearanceOptions}
                  value={appearance}
                  width={controlWidth}
                />
              </SettingRow>
            </View>
          </View>

          <View style={[sharedStyles.section, compact && sharedStyles.sectionCompact]}>
            <Text
              style={[
                sharedStyles.sectionTitle,
                compact && sharedStyles.sectionTitleCompact,
              ]}
            >
              {labels.settings.dataTitle}
            </Text>
            <View
              style={[
                sharedStyles.sectionCard,
                compact && sharedStyles.sectionCardCompact,
              ]}
            >
              <Pressable
                accessibilityRole="button"
                onBlur={() => setFocusedRow(null)}
                onFocus={() => setFocusedRow('statistics')}
                onHoverIn={() => setHoveredRow('statistics')}
                onHoverOut={() => setHoveredRow(null)}
                onPress={onOpenStatistics}
                style={({ pressed }) => [
                  sharedStyles.linkRow,
                  compact && sharedStyles.linkRowCompact,
                  hoveredRow === 'statistics' && sharedStyles.linkRowHovered,
                  focusedRow === 'statistics' && sharedStyles.settingRowFocused,
                  pressed && sharedStyles.linkRowPressed,
                ]}
              >
                <View
                  style={[
                    sharedStyles.linkIcon,
                    compact && sharedStyles.linkIconCompact,
                  ]}
                >
                  <Ionicons
                    color={color.accentText}
                    name="stats-chart"
                    size={compact ? 17 : 19}
                  />
                </View>
                <View style={sharedStyles.linkCopy}>
                  <Text
                    style={[
                      sharedStyles.settingTitle,
                      compact && sharedStyles.settingTitleCompact,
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
                  onFocusChange={(focused) =>
                    setFocusedRow(focused ? 'trash-retention' : null)
                  }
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
            </View>
          </View>

          <View style={[sharedStyles.section, compact && sharedStyles.sectionCompact]}>
            <Text
              style={[
                sharedStyles.sectionTitle,
                compact && sharedStyles.sectionTitleCompact,
              ]}
            >
              {labels.settings.visibleViewsTitle}
            </Text>
            <View
              style={[
                sharedStyles.sectionCard,
                compact && sharedStyles.sectionCardCompact,
              ]}
            >
              {OPTIONAL_NAVIGATION_ITEM_IDS.map((id) => {
                const visible = !hiddenNavigationItems.includes(id);
                return (
                  <SettingRow
                    compact={compact}
                    key={id}
                    stacked={false}
                    title={labels.navigation[id]}
                  >
                    <Pressable
                      accessibilityLabel={labels.navigation[id]}
                      accessibilityRole="switch"
                      accessibilityState={{ checked: visible }}
                      onPress={() =>
                        onNavigationVisibilityChange(id, !visible)
                      }
                      style={[
                        sharedStyles.toggle,
                        compact && sharedStyles.toggleCompact,
                        visible && sharedStyles.toggleActive,
                      ]}
                    >
                      <View
                        style={[
                          sharedStyles.toggleThumb,
                          compact && sharedStyles.toggleThumbCompact,
                          visible && sharedStyles.toggleThumbActive,
                        ]}
                      />
                    </Pressable>
                  </SettingRow>
                );
              })}
            </View>
          </View>

          <DesktopSettingsSections
            controlWidth={controlWidth}
            language={language}
            stacked={stacked}
          />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

export default SettingsScreen;
