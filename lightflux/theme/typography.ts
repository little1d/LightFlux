import type { TextStyle } from 'react-native';

/**
 * The type scale. Page titles, section titles and captions across the app come
 * from here instead of one-off `fontSize` numbers, so every screen has the same
 * hierarchy and a change lands everywhere at once.
 *
 * Sizes are in points; React Native applies the platform's own scaling.
 */
type Style = Pick<
  TextStyle,
  'fontSize' | 'fontWeight' | 'letterSpacing' | 'lineHeight'
>;

export const type = {
  /** The title at the top of a page ("项目", "已完成"). */
  pageTitle: { fontSize: 22, fontWeight: '600', letterSpacing: -0.4 },
  /** The same title in a narrow window or the slide-over panel. */
  pageTitleCompact: { fontSize: 19, fontWeight: '600', letterSpacing: -0.2 },
  /** One line under a page title. */
  pageSubtitle: { fontSize: 12, lineHeight: 18 },
  /** A heading inside a card or a section. */
  sectionTitle: { fontSize: 14, fontWeight: '600' },
  /** A group label above a card, e.g. "显示页面". */
  groupLabel: { fontSize: 11, fontWeight: '600', letterSpacing: 0.4 },
  /** Metadata: dates, counts, hints. */
  caption: { fontSize: 11, lineHeight: 16 },
} as const satisfies Record<string, Style>;
