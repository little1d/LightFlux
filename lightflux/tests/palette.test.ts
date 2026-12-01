import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PROJECT_COLOR as SHARED_DEFAULT,
  PROJECT_COLORS as SHARED_PROJECT_COLORS,
} from '@lightflux/domain';

import {
  DEFAULT_PROJECT_COLOR,
  MILESTONE_COLORS,
  PROJECT_COLORS,
  nextProjectColor,
} from '../theme/palette';

describe('user data palette', () => {
  it('matches the shared domain rules used by the CLI and loopback API', () => {
    expect(DEFAULT_PROJECT_COLOR).toBe(SHARED_DEFAULT);
    expect([...PROJECT_COLORS]).toEqual(SHARED_PROJECT_COLORS);
  });

  it('cycles new Project colors starting from the default', () => {
    expect(nextProjectColor(0)).toBe(DEFAULT_PROJECT_COLOR);
    expect(nextProjectColor(PROJECT_COLORS.length)).toBe(DEFAULT_PROJECT_COLOR);
    expect(nextProjectColor(1)).toBe(PROJECT_COLORS[1]);
  });

  it('only stores six-digit hex swatches', () => {
    for (const swatch of [...PROJECT_COLORS, ...MILESTONE_COLORS]) {
      expect(swatch).toMatch(/^#[0-9A-F]{6}$/);
    }
  });
});
