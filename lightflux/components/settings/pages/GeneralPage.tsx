import { useState } from 'react';
import { translations } from '../../../content';
import { useTodoStore } from '../../../store/todoStore';
import { setAppearance, useAppearance } from '../../../theme';
import type { Appearance } from '../../../theme';
import { Language, OPTIONAL_NAVIGATION_ITEM_IDS } from '../../../types/todo';
import {
  requestNotificationPermission,
} from '../../../services/reminderNotifications';
import {
  REMINDER_LEAD_OPTIONS,
  setTaskReminderLeadMinutes,
  setTaskRemindersEnabled,
  useTaskReminderLeadMinutes,
  useTaskRemindersEnabled,
} from '../../../services/reminderSettings';
import type { ReminderLeadMinutes } from '../../../services/reminderSettings';
import { useToast } from '../../ui/ToastProvider';
import { SettingsSection } from '../SettingsSection';
import { SettingOption, SettingRow, SettingSelect } from '../SettingsControls';
import SettingsSwitch from '../SettingsSwitch';
import type { SettingsPageProps } from '../settingsPages';

const GeneralPage = ({
  compact,
  controlWidth,
  hiddenNavigationItems,
  language,
  onNavigationVisibilityChange,
  stacked,
}: SettingsPageProps) => {
  const labels = translations[language];
  const notify = useToast();
  const taskReminders = useTaskRemindersEnabled();
  const reminderLead = useTaskReminderLeadMinutes();
  const leadOptions: SettingOption<string>[] = REMINDER_LEAD_OPTIONS.map(
    (minutes) => ({
      label: labels.reminders.leadOption(minutes),
      value: String(minutes),
    }),
  );
  const [focusedRow, setFocusedRow] = useState<string | null>(null);
  const appearance = useAppearance();
  const setLanguage = useTodoStore((state) => state.setLanguage);
  // Ask the OS first; only store "on" once permission is actually granted.
  const toggleTaskReminders = async (next: boolean) => {
    if (next) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        notify(labels.reminders.permissionDenied, 'error');
        return;
      }
    }
    setTaskRemindersEnabled(next);
  };
  const focus = (row: string) => (focused: boolean) =>
    setFocusedRow(focused ? row : null);
  const appearanceOptions: { label: string; value: Appearance }[] = [
    { label: labels.settings.appearanceSystem, value: 'system' },
    { label: labels.settings.appearanceLight, value: 'light' },
    { label: labels.settings.appearanceDark, value: 'dark' },
  ];
  const languageOptions: SettingOption<Language>[] = [
    { label: labels.settings.chinese, value: 'zh' },
    { label: labels.settings.english, value: 'en' },
  ];

  return (
    <>
      <SettingsSection compact={compact}>
        <SettingRow
          compact={compact}
          focused={focusedRow === 'language'}
          stacked={stacked}
          title={labels.settings.languageTitle}
        >
          <SettingSelect
            closeLabel={labels.cancel}
            compact={compact}
            onFocusChange={focus('language')}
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
            onFocusChange={focus('appearance')}
            onSelect={setAppearance}
            options={appearanceOptions}
            value={appearance}
            width={controlWidth}
          />
        </SettingRow>
      </SettingsSection>

      <SettingsSection compact={compact}>
        <SettingRow
          compact={compact}
          description={labels.reminders.settingDescription}
          focused={focusedRow === 'reminders'}
          stacked={stacked}
          title={labels.reminders.settingTitle}
        >
          <SettingsSwitch
            label={labels.reminders.settingTitle}
            onChange={(next) => void toggleTaskReminders(next)}
            onFocusChange={focus('reminders')}
            size={compact ? 'compact' : 'default'}
            value={taskReminders}
          />
        </SettingRow>
        {taskReminders ? (
          <SettingRow
            compact={compact}
            focused={focusedRow === 'reminder-lead'}
            stacked={stacked}
            title={labels.reminders.leadTitle}
          >
            <SettingSelect
              closeLabel={labels.cancel}
              compact={compact}
              onFocusChange={focus('reminder-lead')}
              onSelect={(value) =>
                setTaskReminderLeadMinutes(
                  Number(value) as ReminderLeadMinutes,
                )
              }
              options={leadOptions}
              value={String(reminderLead)}
              width={controlWidth}
            />
          </SettingRow>
        ) : null}
      </SettingsSection>

      <SettingsSection
        compact={compact}
        title={labels.settings.visibleViewsTitle}
      >
        {OPTIONAL_NAVIGATION_ITEM_IDS.map((id) => {
          const visible = !hiddenNavigationItems.includes(id);
          return (
            <SettingRow
              compact={compact}
              focused={focusedRow === `view-${id}`}
              key={id}
              stacked={false}
              title={labels.navigation[id]}
            >
              <SettingsSwitch
                label={labels.navigation[id]}
                onChange={(next) => onNavigationVisibilityChange(id, next)}
                onFocusChange={focus(`view-${id}`)}
                size={compact ? 'compact' : 'default'}
                value={visible}
              />
            </SettingRow>
          );
        })}
      </SettingsSection>
    </>
  );
};

export default GeneralPage;
