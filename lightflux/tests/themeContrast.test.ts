import { describe, expect, it } from 'vitest';

import { colorTokens } from '../theme/tokens';

/**
 * Contrast guard for both themes (WCAG 2.1 AA).
 *
 * Text tokens are checked against every surface they can sit on. Translucent
 * surfaces are composited over the window canvas first, which is what the user
 * actually sees under the glass.
 */

type Rgba = { r: number; g: number; b: number; a: number };

const parse = (value: string): Rgba => {
  const hex = value.trim().match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 };
  }
  const rgb = value
    .trim()
    .match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i);
  if (rgb) {
    return {
      r: Number(rgb[1]),
      g: Number(rgb[2]),
      b: Number(rgb[3]),
      a: rgb[4] === undefined ? 1 : Number(rgb[4]),
    };
  }
  throw new Error(`Unsupported colour: ${value}`);
};

const over = (top: Rgba, bottom: Rgba): Rgba => ({
  r: top.r * top.a + bottom.r * (1 - top.a),
  g: top.g * top.a + bottom.g * (1 - top.a),
  b: top.b * top.a + bottom.b * (1 - top.a),
  a: 1,
});

const channel = (value: number) => {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const luminance = ({ r, g, b }: Rgba) =>
  0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);

const ratio = (left: Rgba, right: Rgba) => {
  const a = luminance(left);
  const b = luminance(right);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
};

const theme = (index: 0 | 1) => {
  const canvas = parse(colorTokens['bg-canvas'][index]);
  const surface = (token: keyof typeof colorTokens) =>
    over(parse(colorTokens[token][index]), canvas);
  return {
    canvas,
    surfaces: {
      canvas,
      card: surface('surface-card'),
      solid: surface('surface-solid'),
      sunken: surface('surface-sunken'),
    },
  };
};

// Each text role's floor against the surface it sits on. The token file
// documents the same intent; this test is what actually holds it.
const TEXT_FLOORS: Array<{
  token: keyof typeof colorTokens;
  floor: number;
  surfaces: Array<'canvas' | 'card' | 'solid' | 'sunken'>;
}> = [
  { token: 'text-primary', floor: 7, surfaces: ['canvas', 'card', 'solid', 'sunken'] },
  { token: 'text-secondary', floor: 4.5, surfaces: ['canvas', 'card', 'solid', 'sunken'] },
  { token: 'text-tertiary', floor: 4.5, surfaces: ['canvas', 'card', 'solid'] },
  { token: 'text-quaternary', floor: 3, surfaces: ['canvas', 'card'] },
  { token: 'accent-text', floor: 4.5, surfaces: ['canvas', 'card', 'solid'] },
  { token: 'danger-text', floor: 4.5, surfaces: ['canvas', 'card'] },
  { token: 'success-text', floor: 4.5, surfaces: ['canvas', 'card'] },
  { token: 'warning-text', floor: 3, surfaces: ['canvas', 'card'] },
];

describe.each([
  ['light', 0],
  ['dark', 1],
] as const)('%s theme contrast', (name, index) => {
  const { surfaces } = theme(index);

  it('keeps every text role above its floor', () => {
    const failures: string[] = [];
    for (const { token, floor, surfaces: on } of TEXT_FLOORS) {
      const text = parse(colorTokens[token][index]);
      for (const surfaceName of on) {
        const value = ratio(text, surfaces[surfaceName]);
        if (value < floor) {
          failures.push(
            `${token} on ${surfaceName}: ${value.toFixed(2)} < ${floor}`,
          );
        }
      }
    }
    expect(failures).toEqual([]);
  });
});
