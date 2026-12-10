import type Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import type { DimensionValue } from 'react-native';

import type { Language, OptionalNavigationItemId } from '../../types/todo';

export type SettingsPageId =
  | 'profile'
  | 'general'
  | 'data'
  | 'feedback'
  | 'shortcuts'
  | 'updates'
  | 'dock';

export type SettingsGroupId = 'personal' | 'app' | 'desktop';

/** Props every page receives from the shell. */
export interface SettingsPageProps {
  compact: boolean;
  controlWidth: DimensionValue;
  hiddenNavigationItems: OptionalNavigationItemId[];
  language: Language;
  onNavigationVisibilityChange: (
    id: OptionalNavigationItemId,
    visible: boolean,
  ) => void;
  onOpenStatistics: () => void;
  stacked: boolean;
}

export interface SettingsPageDefinition {
  /** Which runtime can show this page; desktop-only pages stay hidden on web. */
  available: (environment: { isDesktop: boolean; isMacos: boolean }) => boolean;
  group: SettingsGroupId;
  icon: ComponentProps<typeof Ionicons>['name'];
  id: SettingsPageId;
  /** Extra search terms beyond the page title, in both languages. */
  keywords: string[];
}

/**
 * The settings navigation is built from this list, so adding a page means
 * adding an entry and a component — the shell does not grow.
 */
export const SETTINGS_PAGES: SettingsPageDefinition[] = [
  {
    id: 'profile',
    group: 'personal',
    icon: 'person-circle-outline',
    keywords: ['头像', 'avatar', '照片', 'photo', 'profile'],
    available: () => true,
  },
  {
    id: 'general',
    group: 'app',
    icon: 'options-outline',
    keywords: [
      'language',
      '语言',
      '中文',
      'english',
      'appearance',
      '外观',
      '深色',
      'dark',
      'light',
      '主题',
    ],
    available: () => true,
  },
  {
    id: 'data',
    group: 'app',
    icon: 'file-tray-full-outline',
    keywords: [
      'backup',
      '备份',
      'export',
      '导出',
      'import',
      '恢复',
      'trash',
      '垃圾桶',
      'retention',
      '保留',
      '统计',
      'statistics',
    ],
    available: () => true,
  },
  {
    id: 'feedback',
    group: 'app',
    icon: 'chatbubble-ellipses-outline',
    keywords: [
      'feedback',
      '反馈',
      'bug',
      '问题',
      'issue',
      'github',
      '建议',
      'idea',
      'report',
    ],
    available: () => true,
  },
  {
    id: 'shortcuts',
    group: 'app',
    icon: 'keypad-outline',
    keywords: [
      'shortcut',
      'shortcuts',
      'keyboard',
      '快捷键',
      '键盘',
      '按键',
      '⌘',
      'ctrl',
    ],
    available: () => true,
  },
  {
    id: 'updates',
    group: 'desktop',
    icon: 'cloud-download-outline',
    keywords: ['update', '更新', 'version', '版本', 'download', '下载'],
    available: ({ isDesktop }) => isDesktop,
  },
  {
    id: 'dock',
    group: 'desktop',
    icon: 'laptop-outline',
    keywords: [
      'dock',
      '窗口',
      'window',
      'badge',
      '角标',
      'icon',
      '图标',
      '关闭',
      'close',
    ],
    available: ({ isDesktop, isMacos }) => isDesktop && isMacos,
  },
];

export const SETTINGS_GROUP_ORDER: SettingsGroupId[] = [
  'personal',
  'app',
  'desktop',
];

/**
 * Search across page titles and keywords. An empty query keeps every page, and
 * matching ignores case so "Dock" and "dock" behave the same.
 */
export const filterSettingsPages = (
  pages: SettingsPageDefinition[],
  query: string,
  titleOf: (id: SettingsPageId) => string,
): SettingsPageDefinition[] => {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return pages;
  return pages.filter((page) =>
    [titleOf(page.id), ...page.keywords].some((term) =>
      term.toLocaleLowerCase().includes(needle),
    ),
  );
};
