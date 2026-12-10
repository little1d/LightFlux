import { describe, expect, it } from 'vitest';

import { translations } from '../content';
import {
  filterSettingsPages,
  SETTINGS_GROUP_ORDER,
  SETTINGS_PAGES,
} from '../components/settings/settingsPages';

const visible = (environment: { isDesktop: boolean; isMacos: boolean }) =>
  SETTINGS_PAGES.filter((page) => page.available(environment)).map(
    (page) => page.id,
  );

describe('settings navigation', () => {
  it('shows desktop-only pages only where they apply', () => {
    expect(visible({ isDesktop: false, isMacos: false })).toEqual([
      'profile',
      'general',
      'data',
      'feedback',
      'shortcuts',
    ]);
    expect(visible({ isDesktop: true, isMacos: false })).toEqual([
      'profile',
      'general',
      'data',
      'feedback',
      'shortcuts',
      'updates',
    ]);
    expect(visible({ isDesktop: true, isMacos: true })).toContain('dock');
  });

  it('names every page and group in both languages', () => {
    for (const language of ['zh', 'en'] as const) {
      const labels = translations[language].settings;
      for (const page of SETTINGS_PAGES) {
        expect(labels.pages[page.id]).toBeTruthy();
      }
      for (const group of SETTINGS_GROUP_ORDER) {
        expect(labels.groups[group]).toBeTruthy();
      }
    }
  });

  it('places every page in a known group, with unique ids', () => {
    const ids = SETTINGS_PAGES.map((page) => page.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const page of SETTINGS_PAGES) {
      expect(SETTINGS_GROUP_ORDER).toContain(page.group);
    }
  });

  it('searches titles and keywords without regard to case', () => {
    const titles = translations.zh.settings.pages;
    const find = (query: string) =>
      filterSettingsPages(SETTINGS_PAGES, query, (id) => titles[id]).map(
        (page) => page.id,
      );
    expect(find('')).toHaveLength(SETTINGS_PAGES.length);
    expect(find('  ')).toHaveLength(SETTINGS_PAGES.length);
    expect(find('深色')).toEqual(['general']);
    expect(find('DOCK')).toEqual(['dock']);
    expect(find('备份')).toEqual(['data']);
    expect(find('软件更新')).toEqual(['updates']);
    expect(find('不存在的设置')).toEqual([]);
  });
});
