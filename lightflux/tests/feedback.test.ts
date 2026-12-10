import { describe, expect, it } from 'vitest';

import {
  buildFeedbackFile,
  buildFeedbackIssue,
  feedbackFileName,
  buildShortIssueUrl,
  describePlatform,
  FEEDBACK_ISSUE_URL,
  fitsPrefilledIssue,
} from '../services/feedback';

const labels = {
  details: 'Details',
  environment: 'Environment',
  screenshots: 'Screenshots',
  screenshotsHint: 'Paste screenshots here.',
};

const environment = {
  appVersion: '1.1.8',
  language: 'en' as const,
  platform: 'macOS',
  runtime: 'desktop' as const,
};

describe('feedback issue', () => {
  it('prefixes the title with the issue kind and prefills the link', () => {
    const issue = buildFeedbackIssue(
      { body: 'It crashed.', environment, kind: 'bug', subject: 'Crash on launch' },
      labels,
    );

    expect(issue.subject).toBe('[Bug] Crash on launch');
    expect(issue.url.startsWith(`${FEEDBACK_ISSUE_URL}?`)).toBe(true);
    expect(issue.url).toContain('labels=bug');

    const query = new URL(issue.url).searchParams;
    expect(query.get('title')).toBe('[Bug] Crash on launch');
    expect(query.get('labels')).toBe('bug');
    expect(query.get('body')).toBe(issue.body);
  });

  it('maps each kind to its GitHub label', () => {
    const url = (kind: 'bug' | 'idea' | 'question') =>
      new URL(
        buildFeedbackIssue({ body: 'x', environment: null, kind, subject: 's' }, labels)
          .url,
      ).searchParams.get('labels');

    expect(url('bug')).toBe('bug');
    expect(url('idea')).toBe('enhancement');
    expect(url('question')).toBe('question');
  });

  it('falls back to the first line of the details when the subject is empty', () => {
    const issue = buildFeedbackIssue(
      {
        body: '\n  Longer explanation\nsecond line',
        environment: null,
        kind: 'idea',
        subject: '   ',
      },
      labels,
    );

    expect(issue.subject).toBe('[Idea] Longer explanation');
  });

  it('never produces an empty title', () => {
    const issue = buildFeedbackIssue(
      { body: '  \n ', environment: null, kind: 'question', subject: '' },
      labels,
    );

    expect(issue.subject).toBe('[Question] LightFlux feedback');
  });

  it('includes the app environment only when it is passed', () => {
    const withEnvironment = buildFeedbackIssue(
      { body: 'Details', environment, kind: 'bug', subject: 's' },
      labels,
    );
    const withoutEnvironment = buildFeedbackIssue(
      { body: 'Details', environment: null, kind: 'bug', subject: 's' },
      labels,
    );

    expect(withEnvironment.body).toContain('### Environment');
    expect(withEnvironment.body).toContain('- LightFlux 1.1.8 (desktop)');
    expect(withEnvironment.body).toContain('- macOS');
    expect(withEnvironment.body).toContain('- Language: English');
    expect(withoutEnvironment.body).not.toContain('### Environment');
  });

  it('keeps the details section even when the body is empty', () => {
    const issue = buildFeedbackIssue(
      { body: '   ', environment: null, kind: 'bug', subject: 's' },
      labels,
    );

    expect(issue.body).toContain('### Details\n—');
    expect(issue.body).toContain('### Screenshots');
  });

  it('flags links that are too long for a prefill', () => {
    const short = buildFeedbackIssue(
      { body: 'short', environment: null, kind: 'bug', subject: 's' },
      labels,
    );
    const long = buildFeedbackIssue(
      {
        body: '很长的描述'.repeat(1200),
        environment: null,
        kind: 'bug',
        subject: 's',
      },
      labels,
    );

    expect(fitsPrefilledIssue(short)).toBe(true);
    expect(fitsPrefilledIssue(long)).toBe(false);
    expect(buildShortIssueUrl(long)).toBe(
      `${FEEDBACK_ISSUE_URL}?title=${encodeURIComponent(long.subject)}`,
    );
  });
});

describe('feedback environment', () => {
  it('keeps only the platform family from the user agent', () => {
    expect(describePlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)')).toBe(
      'macOS',
    );
    expect(describePlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe(
      'Windows',
    );
    expect(describePlatform('Mozilla/5.0 (X11; Linux x86_64)')).toBe('Linux');
    expect(describePlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)')).toBe(
      'iOS',
    );
    expect(describePlatform('Unknown agent')).toBe('Web');
  });
});

describe('feedback bundle', () => {
  it('writes a Markdown file whose heading is the issue subject', () => {
    const issue = buildFeedbackIssue(
      { body: 'Steps to reproduce', environment, kind: 'bug', subject: 'Crash' },
      labels,
    );

    expect(buildFeedbackFile(issue)).toBe(`# ${issue.subject}\n\n${issue.body}\n`);
  });

  it('names the bundle with a filesystem-safe timestamp', () => {
    const name = feedbackFileName(new Date('2026-02-03T04:05:06.789Z'));

    expect(name).toBe('lightflux-feedback-2026-02-03T04-05-06-789Z.md');
    expect(name).toMatch(/^lightflux-feedback-[A-Za-z0-9._-]+\.md$/);
  });
});
