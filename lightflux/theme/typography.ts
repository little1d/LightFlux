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
  /**
   * The title at the top of a page ("项目", "已完成"). Medium rather than
   * semibold: PingFang SC's 600 cut reads heavy beside glass surfaces, and the
   * title should anchor the page rather than outweigh its content.
   */
  pageTitle: { fontSize: 20, fontWeight: '500', letterSpacing: 0, lineHeight: 26 },
  /** The same title in a narrow window or the slide-over panel. */
  pageTitleCompact: { fontSize: 18, fontWeight: '500', letterSpacing: 0, lineHeight: 24 },
  /** One line under a page title, and secondary headings like "2026年12月". */
  pageSubtitle: { fontSize: 13, lineHeight: 19 },
  /** A heading inside a card or a section. */
  sectionTitle: { fontSize: 15, fontWeight: '600', lineHeight: 21 },
  /** A group label above a card, e.g. "显示页面". */
  groupLabel: { fontSize: 11, fontWeight: '600', letterSpacing: 0.4 },
  /** Metadata: dates, counts, hints. 12px is the floor for text people read. */
  caption: { fontSize: 12, lineHeight: 17 },
} as const satisfies Record<string, Style>;
