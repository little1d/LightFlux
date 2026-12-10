import { describe, expect, it } from 'vitest';

import { translations } from '../content';
import {
  formatShortcutKeys,
  isMacPlatform,
  SHORTCUT_GROUPS,
  SHORTCUTS,
} from '../config/shortcuts';

describe('shortcut reference', () => {
  it('has a label in both languages for every shortcut', () => {
    for (const language of ['zh', 'en'] as const) {
      const labels = translations[language].settings.shortcutLabels;
      const groupLabels = translations[language].settings.shortcutGroups;
      for (const shortcut of SHORTCUTS) {
        expect(labels[shortcut.id]).toBeTruthy();
        expect(groupLabels[shortcut.group]).toBeTruthy();
      }
      for (const group of SHORTCUT_GROUPS) {
        expect(groupLabels[group]).toBeTruthy();
      }
    }
  });

  it('lists each shortcut once, in a known group', () => {
    const ids = SHORTCUTS.map((shortcut) => shortcut.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const shortcut of SHORTCUTS) {
      expect(SHORTCUT_GROUPS).toContain(shortcut.group);
      expect(shortcut.keys.length).toBeGreaterThan(0);
    }
  });

  it('covers the global keys the app actually listens for', () => {
    const keys = (id: string) =>
      SHORTCUTS.find((shortcut) => shortcut.id === id)?.keys.join('+');

    expect(keys('new-task')).toBe('Mod+N');
    expect(keys('search')).toBe('Mod+F');
    expect(keys('settings')).toBe('Mod+,');
    expect(keys('close-overlay')).toBe('Esc');
    for (const digit of ['1', '2', '3', '4', '5', '6']) {
      expect(
        SHORTCUTS.some((shortcut) => shortcut.keys.join('+') === `Mod+${digit}`),
      ).toBe(true);
    }
  });

  it('renders the modifier for the platform', () => {
    expect(formatShortcutKeys(['Mod', 'N'], true)).toEqual(['⌘', 'N']);
    expect(formatShortcutKeys(['Mod', 'N'], false)).toEqual(['Ctrl', 'N']);
    expect(formatShortcutKeys(['Shift', 'Enter'], true)).toEqual([
      'Shift',
      'Enter',
    ]);
  });

  it('detects macOS from the user agent', () => {
    expect(
      isMacPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'),
    ).toBe(true);
    expect(isMacPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe(
      false,
    );
  });
});
