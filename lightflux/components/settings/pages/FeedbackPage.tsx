import { useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { inputAccentProps } from '../../../config/input';
import { translations } from '../../../content';
import {
  openExternalUrl,
  saveFeedbackBundle,
} from '../../../services/desktopRuntime';
import {
  buildFeedbackFile,
  buildFeedbackIssue,
  buildShortIssueUrl,
  describePlatform,
  feedbackFileName,
  fitsPrefilledIssue,
  type FeedbackKind,
} from '../../../services/feedback';
import { useDesktopStore } from '../../../store/desktopStore';
import { color } from '../../../theme';
import { copyText } from '../../../utils/clipboard';
import Button from '../../ui/Button';
import { useToast } from '../../ui/ToastProvider';
import { SettingsSection } from '../SettingsSection';
import { SettingOption, SettingRow, SettingSelect } from '../SettingsControls';
import SettingsSwitch from '../SettingsSwitch';
import styles from '../styles';
import type { SettingsPageProps } from '../settingsPages';

/**
 * Feedback: compose a GitHub issue locally and hand it to GitHub. Nothing is
 * sent by the app — opening the issue uses the user's own browser session, and
 * the copy action covers offline machines.
 */
const FeedbackPage = ({
  compact,
  controlWidth,
  language,
  stacked,
}: SettingsPageProps) => {
  const labels = translations[language].settings;
  const closeLabel = translations[language].cancel;
  const environment = useDesktopStore((state) => state.environment);
  const notify = useToast();
  const [kind, setKind] = useState<FeedbackKind>('bug');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [includeEnvironment, setIncludeEnvironment] = useState(true);
  const [focusedRow, setFocusedRow] = useState<string | null>(null);
  const focus = (row: string) => (focused: boolean) =>
    setFocusedRow(focused ? row : null);

  const issue = useMemo(
    () =>
      buildFeedbackIssue(
        {
          body: details,
          environment: includeEnvironment
            ? {
                appVersion: environment.currentVersion,
                language,
                platform: describePlatform(navigator.userAgent),
                runtime: environment.isDesktop ? 'desktop' : 'web',
              }
            : null,
          kind,
          subject,
        },
        {
          details: labels.feedbackBody,
          environment: labels.feedbackEnvironment,
          screenshots: labels.feedbackScreenshots,
          screenshotsHint: labels.feedbackScreenshotsHint,
        },
      ),
    [
      details,
      environment.currentVersion,
      environment.isDesktop,
      includeEnvironment,
      kind,
      labels,
      language,
      subject,
    ],
  );

  const kindOptions: SettingOption<FeedbackKind>[] = [
    { label: labels.feedbackKinds.bug, value: 'bug' },
    { label: labels.feedbackKinds.idea, value: 'idea' },
    { label: labels.feedbackKinds.question, value: 'question' },
  ];
  const isEmpty = !subject.trim() && !details.trim();

  const openIssue = async () => {
    if (isEmpty) {
      notify(labels.feedbackEmpty, 'error');
      return;
    }
    try {
      if (fitsPrefilledIssue(issue)) {
        await openExternalUrl(issue.url);
        return;
      }
      // A link this long is unreliable; open the title and copy the details.
      const copied = await copyText(`${issue.subject}\n\n${issue.body}`);
      await openExternalUrl(buildShortIssueUrl(issue));
      notify(
        copied ? labels.feedbackTooLong : labels.feedbackCopyFailed,
        copied ? 'success' : 'error',
      );
    } catch (error) {
      console.warn('Unable to open the feedback issue.', error);
      notify(labels.feedbackOpenFailed, 'error');
    }
  };

  const copyIssue = async () => {
    if (isEmpty) {
      notify(labels.feedbackEmpty, 'error');
      return;
    }
    const copied = await copyText(`${issue.subject}\n\n${issue.body}`);
    notify(
      copied ? labels.feedbackCopied : labels.feedbackCopyFailed,
      copied ? 'success' : 'error',
    );
  };

  const saveFile = async () => {
    if (isEmpty) {
      notify(labels.feedbackEmpty, 'error');
      return;
    }
    try {
      await saveFeedbackBundle(
        buildFeedbackFile(issue),
        feedbackFileName(new Date()),
      );
      notify(labels.feedbackSaved, 'success');
    } catch (error) {
      console.warn('Unable to save the feedback bundle.', error);
      notify(labels.feedbackSaveFailed, 'error');
    }
  };

  return (
    <>
      <SettingsSection compact={compact}>
        <SettingRow
          compact={compact}
          focused={focusedRow === 'kind'}
          stacked={stacked}
          title={labels.feedbackKind}
        >
          <SettingSelect
            closeLabel={closeLabel}
            compact={compact}
            onFocusChange={focus('kind')}
            onSelect={setKind}
            options={kindOptions}
            value={kind}
            width={controlWidth}
          />
        </SettingRow>
        <SettingRow
          compact={compact}
          focused={focusedRow === 'subject'}
          stacked={stacked}
          title={labels.feedbackSubject}
        >
          <TextInput
            {...inputAccentProps}
            accessibilityLabel={labels.feedbackSubject}
            maxLength={120}
            onBlur={() => focus('subject')(false)}
            onChangeText={setSubject}
            onFocus={() => focus('subject')(true)}
            placeholder={labels.feedbackSubjectPlaceholder}
            placeholderTextColor={color.textTertiary}
            style={[styles.feedbackSubjectInput, { width: controlWidth }]}
            value={subject}
          />
        </SettingRow>
        <View
          style={[
            styles.feedbackField,
            compact && styles.feedbackFieldCompact,
            focusedRow === 'details' && styles.settingRowFocused,
          ]}
        >
          <Text
            style={[
              styles.settingTitle,
              compact && styles.settingTitleCompact,
            ]}
          >
            {labels.feedbackBody}
          </Text>
          <TextInput
            {...inputAccentProps}
            accessibilityLabel={labels.feedbackBody}
            multiline
            onBlur={() => focus('details')(false)}
            onChangeText={setDetails}
            onFocus={() => focus('details')(true)}
            placeholder={labels.feedbackBodyPlaceholder}
            placeholderTextColor={color.textTertiary}
            style={styles.feedbackDetailsInput}
            value={details}
          />
        </View>
      </SettingsSection>

      <SettingsSection compact={compact}>
        <SettingRow
          compact={compact}
          description={labels.feedbackDiagnosticsDescription}
          focused={focusedRow === 'environment'}
          stacked={stacked}
          title={labels.feedbackDiagnostics}
        >
          <SettingsSwitch
            label={labels.feedbackDiagnostics}
            onChange={setIncludeEnvironment}
            onFocusChange={focus('environment')}
            size={compact ? 'compact' : 'default'}
            value={includeEnvironment}
          />
        </SettingRow>
      </SettingsSection>

      <Text style={styles.feedbackNote}>{labels.feedbackPrivacyNote}</Text>

      <SettingsSection compact={compact} title={labels.feedbackPreview}>
        <Text selectable style={styles.feedbackPreview}>
          {issue.subject}
          {'\n\n'}
          {issue.body}
        </Text>
      </SettingsSection>

      <View style={styles.feedbackActions}>
        <Button
          label={labels.feedbackOpenIssue}
          onPress={() => void openIssue()}
          size="small"
        />
        <Button
          label={labels.feedbackCopy}
          onPress={() => void copyIssue()}
          size="small"
          variant="secondary"
        />
        <Button
          label={labels.feedbackSave}
          onPress={() => void saveFile()}
          size="small"
          variant="secondary"
        />
      </View>
    </>
  );
};

export default FeedbackPage;
