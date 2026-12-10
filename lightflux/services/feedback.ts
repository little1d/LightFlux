/**
 * Feedback is a prefilled GitHub issue, not an email: the repository is public,
 * so the app only composes text and hands it to GitHub. No account, token or
 * network call lives here — opening the issue is the user's own browser
 * session, and the app never sends anything by itself.
 */

export const FEEDBACK_ISSUE_URL =
  'https://github.com/little1d/LightFlux/issues/new';

/** GitHub rejects longer prefilled links; beyond this the text is copied instead. */
const MAX_ISSUE_URL_LENGTH = 7500;

export type FeedbackKind = 'bug' | 'idea' | 'question';

export interface FeedbackEnvironment {
  appVersion: string;
  language: 'en' | 'zh';
  platform: string;
  runtime: 'desktop' | 'web';
}

export interface FeedbackDraft {
  body: string;
  environment: FeedbackEnvironment | null;
  kind: FeedbackKind;
  subject: string;
}

/** Localized headings, so the issue reads in the language the app is using. */
export interface FeedbackLabels {
  details: string;
  environment: string;
  screenshots: string;
  screenshotsHint: string;
}

export interface FeedbackIssue {
  body: string;
  subject: string;
  /** Prefilled new-issue link. */
  url: string;
}

/** Issue titles stay in English so the tracker reads the same in both languages. */
const KIND_LABELS: Record<FeedbackKind, string> = {
  bug: 'Bug',
  idea: 'Idea',
  question: 'Question',
};

export const feedbackKindLabels: Record<FeedbackKind, string> = {
  bug: 'bug',
  idea: 'enhancement',
  question: 'question',
};

const LANGUAGE_NAMES: Record<'en' | 'zh', string> = {
  en: 'English',
  zh: '简体中文',
};

/**
 * A short platform name from the user agent. Only the family is kept — no
 * screen size, hostname or device identifiers leave the app.
 */
export const describePlatform = (userAgent: string): string => {
  if (/Windows/i.test(userAgent)) return 'Windows';
  if (/Android/i.test(userAgent)) return 'Android';
  if (/iPhone|iPad|iPod/i.test(userAgent)) return 'iOS';
  if (/Mac OS X|Macintosh/i.test(userAgent)) return 'macOS';
  if (/Linux/i.test(userAgent)) return 'Linux';
  return 'Web';
};

const firstLine = (value: string): string =>
  value
    .split('\n')
    .map((line) => line.trim())
    .find(Boolean) ?? '';

const truncate = (value: string, max: number): string =>
  value.length <= max ? value : `${value.slice(0, max - 1).trimEnd()}…`;

const environmentLines = (environment: FeedbackEnvironment): string[] => [
  `- LightFlux ${environment.appVersion} (${environment.runtime})`,
  `- ${environment.platform}`,
  `- Language: ${LANGUAGE_NAMES[environment.language]}`,
];

/** The Markdown body shown in the app preview and inserted into the issue. */
export const buildFeedbackBody = (
  draft: FeedbackDraft,
  labels: FeedbackLabels,
): string => {
  const sections = [
    `### ${labels.details}`,
    draft.body.trim() || '—',
  ];
  if (draft.environment) {
    sections.push(
      '',
      `### ${labels.environment}`,
      environmentLines(draft.environment).join('\n'),
    );
  }
  sections.push(
    '',
    `### ${labels.screenshots}`,
    `<!-- ${labels.screenshotsHint} -->`,
  );
  return sections.join('\n');
};

export const buildFeedbackIssue = (
  draft: FeedbackDraft,
  labels: FeedbackLabels,
): FeedbackIssue => {
  const subject =
    draft.subject.trim() ||
    truncate(firstLine(draft.body), 60) ||
    'LightFlux feedback';
  const title = `[${KIND_LABELS[draft.kind]}] ${subject}`;
  const body = buildFeedbackBody(draft, labels);
  const query = [
    `title=${encodeURIComponent(title)}`,
    `body=${encodeURIComponent(body)}`,
    `labels=${encodeURIComponent(feedbackKindLabels[draft.kind])}`,
  ].join('&');
  return { body, subject: title, url: `${FEEDBACK_ISSUE_URL}?${query}` };
};

/** Whether a prefilled link stays short enough to open reliably. */
export const fitsPrefilledIssue = (issue: FeedbackIssue): boolean =>
  issue.url.length <= MAX_ISSUE_URL_LENGTH;

/**
 * When the details are too long for a link, open the issue with the title and
 * a pointer only; the caller copies the full body for the user to paste.
 */
export const buildShortIssueUrl = (issue: FeedbackIssue): string =>
  `${FEEDBACK_ISSUE_URL}?title=${encodeURIComponent(issue.subject)}`;

/** The file written by "Save as file", kept in Markdown so it pastes cleanly. */
export const buildFeedbackFile = (issue: FeedbackIssue): string =>
  `# ${issue.subject}\n\n${issue.body}\n`;

export const feedbackFileName = (now: Date): string =>
  `lightflux-feedback-${now.toISOString().replace(/[:.]/g, '-')}.md`;
