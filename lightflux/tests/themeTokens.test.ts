/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';

import { colorTokens, shadowTokens, themeCss } from '../theme/tokens';

// Interface color comes only from theme tokens, so light and dark mode stay
// one table rather than two codebases. User data colors (Project and Milestone
// swatches) are the exception and are listed here explicitly.
// Vite inlines every interface source file as text at test time.
const SOURCES = import.meta.glob<string>(
  [
    '../app/**/*.{ts,tsx}',
    '../components/**/*.{ts,tsx}',
    '../config/**/*.{ts,tsx}',
  ],
  { eager: true, import: 'default', query: '?raw' },
);
const ALLOWED: Record<string, RegExp[]> = {
  // Fallback swatch for a task whose Project has no stored color.
  'components/CalendarScreen.tsx': [/\?\? '#8B7EFF'/],
  'components/calendar/CalendarDay.tsx': [/\?\? '#8B7EFF'/],
  // Milestone swatch choices are stored with the milestone.
  'components/milestones/MilestoneEditorCard.tsx': [/^const COLORS = \[/],
  // Derives a tint from a stored Project color.
  'components/projects/projectProgressStats.ts': [/return `rgba\(/],
};
const RAW_COLOR =
  /#[0-9A-Fa-f]{3,8}\b|rgba?\(\s*\d|\b(?:bg|text|border)-\[#|:\s*(?:white|black)\s*[;}]/;

describe('theme tokens', () => {
  it('keeps raw colors out of interface code', () => {
    expect(Object.keys(SOURCES).length).toBeGreaterThan(50);
    const offenders = Object.entries(SOURCES).flatMap(([path, source]) => {
      const file = path.replace(/^\.\.\//, '');
      const allowed = ALLOWED[file] ?? [];
      return source
        .split('\n')
        .map((line, index) => ({ line: line.trim(), number: index + 1 }))
        .filter(
          ({ line }) =>
            RAW_COLOR.test(line) &&
            !line.startsWith('//') &&
            !line.startsWith('*'),
        )
        .filter(({ line }) => !allowed.some((pattern) => pattern.test(line)))
        .map(({ line, number }) => `${file}:${number}  ${line}`);
    });
    expect(offenders).toEqual([]);
  });

  it('defines a light and a dark value for every token', () => {
    for (const pair of [
      ...Object.values(colorTokens),
      ...Object.values(shadowTokens),
    ]) {
      expect(pair).toHaveLength(2);
      expect(pair[0]).toBeTruthy();
      expect(pair[1]).toBeTruthy();
    }
  });

  it('lets an explicit appearance override the system scheme', () => {
    const css = themeCss();
    expect(css).toContain('@media (prefers-color-scheme: dark)');
    expect(css).toContain(':root:not([data-theme="light"])');
    expect(css).toContain(':root[data-theme="dark"]');
    expect(css).toContain('--lf-text-primary: #1F2033;');
  });
});
