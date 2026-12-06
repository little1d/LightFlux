import { describe, expect, it } from 'vitest';

import { type } from '../theme/typography';

describe('type scale', () => {
  it('has a size for every role a page needs', () => {
    for (const role of [
      'pageTitle',
      'pageTitleCompact',
      'pageSubtitle',
      'sectionTitle',
      'groupLabel',
      'caption',
    ] as const) {
      expect(type[role].fontSize).toBeGreaterThan(0);
    }
  });

  it('keeps the hierarchy ordered', () => {
    expect(type.pageTitle.fontSize).toBeGreaterThan(type.sectionTitle.fontSize);
    expect(type.sectionTitle.fontSize).toBeGreaterThan(type.pageSubtitle.fontSize);
    expect(type.pageSubtitle.fontSize).toBeGreaterThanOrEqual(
      type.caption.fontSize,
    );
  });

  it('steps down, not up, in a narrow window', () => {
    expect(type.pageTitleCompact.fontSize).toBeLessThan(
      type.pageTitle.fontSize,
    );
  });
});
