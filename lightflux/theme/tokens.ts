/**
 * LightFlux design tokens: the single source of truth for interface color.
 *
 * Every token has a light and a dark value. At startup they become CSS custom
 * properties (`--lf-*`), so the theme follows the system appearance and can
 * switch at runtime without re-rendering. Components never use raw hex values;
 * they read `color`, `shadow` and `glass` from `theme/index.ts`, which resolve
 * to `var(--lf-*)` strings. `tests/themeTokens.test.ts` enforces this.
 *
 * Naming is semantic (what a color is for), not descriptive (what it looks
 * like), so that dark mode is one more column rather than a second codebase.
 *
 * User data colors (the swatch a user picks for a Project or Milestone) are not
 * interface tokens and stay as stored hex values.
 */

type Pair = readonly [light: string, dark: string];

export const colorTokens = {
  // Window background behind all panes.
  'bg-canvas': ['#F3F2F8', '#17161F'],
  'bg-canvas-gradient': [
    'radial-gradient(120% 80% at 0% 0%, #F8F7FD 0%, rgba(248,247,253,0) 60%), linear-gradient(165deg, #F5F4FA 0%, #EEECF6 100%)',
    'radial-gradient(110% 70% at 0% 0%, rgba(110,91,232,0.22) 0%, rgba(110,91,232,0) 55%), linear-gradient(170deg, #252136 0%, #1C1A27 42%, #16151D 100%)',
  ],
  'bg-sidebar': ['rgba(255,255,255,0.42)', 'rgba(255,255,255,0.035)'],
  // Behind everything, under the canvas gradient. Transparent in the macOS
  // glass window so the system material shows through.
  'bg-window': ['#F3F2F8', '#17161F'],
  // The main content pane. Transparent normally (the canvas shows through);
  // a translucent tint in the macOS glass window so text stays readable.
  'bg-content': ['transparent', 'transparent'],
  'bg-scrim': ['rgba(28,26,42,0.26)', 'rgba(4,3,10,0.55)'],

  // Surfaces, from flush with the canvas to floating above it.
  'surface-card': ['rgba(255,255,255,0.74)', 'rgba(255,255,255,0.055)'],
  'surface-solid': ['#FFFFFF', '#2A2837'],
  'surface-raised': ['rgba(255,255,255,0.86)', 'rgba(38,35,52,0.86)'],
  'surface-sunken': ['rgba(32,33,54,0.045)', 'rgba(0,0,0,0.22)'],
  'surface-hover': ['rgba(32,33,54,0.045)', 'rgba(255,255,255,0.06)'],
  'surface-pressed': ['rgba(32,33,54,0.085)', 'rgba(255,255,255,0.10)'],
  'surface-track': ['rgba(32,33,54,0.08)', 'rgba(255,255,255,0.10)'],
  'surface-inverse': ['#262537', '#F2F1F7'],

  // Hairlines.
  'border-subtle': ['rgba(32,33,54,0.065)', 'rgba(255,255,255,0.07)'],
  'border-default': ['rgba(32,33,54,0.11)', 'rgba(255,255,255,0.11)'],
  'border-strong': ['rgba(32,33,54,0.20)', 'rgba(255,255,255,0.20)'],
  'border-glass': ['rgba(255,255,255,0.85)', 'rgba(255,255,255,0.09)'],
  // Hairline on inverse surfaces (tooltips) and on solid accent fills.
  'border-inverse': ['rgba(255,255,255,0.14)', 'rgba(31,32,51,0.10)'],
  'border-on-accent': ['rgba(255,255,255,0.35)', 'rgba(255,255,255,0.28)'],
  // Glossy sheen laid over colored fills such as progress bars.
  highlight: ['rgba(255,255,255,0.55)', 'rgba(255,255,255,0.22)'],

  // Text and icons. Grays carry a faint violet tint so they sit with the
  // accent, and each step has a contrast floor against the canvas (WCAG):
  // primary body text, secondary >= 7:1, tertiary (metadata) >= 4.5:1,
  // quaternary (placeholders, disabled, done) >= 3:1.
  'text-primary': ['#1F2033', '#F2F1F7'],
  'text-secondary': ['#4E4D62', '#AAA9BB'],
  'text-tertiary': ['#6A6784', '#9C99B3'],
  'text-quaternary': ['#8986A0', '#706E8B'],
  'text-on-accent': ['#FFFFFF', '#FFFFFF'],
  'text-on-inverse': ['#FFFFFF', '#1F2033'],

  // Accent: violet is functional. Solid fill for the one primary action or
  // the selected item; everything else uses the soft tints.
  accent: ['#6759E8', '#7B6CF0'],
  'accent-hover': ['#594CCD', '#8B7EFF'],
  'accent-pressed': ['#4B3FC4', '#6759E8'],
  'accent-text': ['#5A4CDA', '#B3AAFF'],
  'accent-muted': ['#AFA6F5', '#6E63C4'],
  'accent-soft': ['rgba(103,89,232,0.09)', 'rgba(139,126,255,0.15)'],
  'accent-soft-hover': ['rgba(103,89,232,0.15)', 'rgba(139,126,255,0.23)'],
  'accent-border': ['rgba(103,89,232,0.30)', 'rgba(139,126,255,0.40)'],

  // Status.
  danger: ['#C84F60', '#E46F7F'],
  'danger-text': ['#B04456', '#F28C99'],
  'danger-soft': ['rgba(200,79,96,0.09)', 'rgba(228,111,127,0.15)'],
  'danger-border': ['rgba(200,79,96,0.28)', 'rgba(228,111,127,0.38)'],
  warning: ['#E9A400', '#F2B630'],
  'warning-text': ['#9A6500', '#F5C55A'],
  'warning-soft': ['rgba(233,164,0,0.13)', 'rgba(242,182,48,0.15)'],
  success: ['#20B986', '#34C79A'],
  'success-text': ['#12795A', '#62D8B1'],
  'success-soft': ['rgba(32,185,134,0.11)', 'rgba(52,199,154,0.15)'],
  info: ['#547CF2', '#7C9BFF'],
  'info-soft': ['rgba(84,124,242,0.11)', 'rgba(124,155,255,0.15)'],

  // Glass buttons: resting fill and the brighter fill under the pointer.
  'button-glass': ['rgba(255,255,255,0.62)', 'rgba(255,255,255,0.07)'],
  'button-glass-hover': ['rgba(255,255,255,0.92)', 'rgba(255,255,255,0.12)'],

  // The streak of light that crosses a button on hover.
  'button-sheen': ['rgba(255,255,255,0.75)', 'rgba(255,255,255,0.14)'],
  'button-sheen-accent': ['rgba(255,255,255,0.30)', 'rgba(255,255,255,0.24)'],

  // Tile behind the generated pixel avatar.
  'avatar-tile': ['#F1F0F6', '#2C2A39'],

  // Pictures of the real Dock icon files, so the same in both themes.
  'dock-flux': ['#6759E8', '#6759E8'],
  'dock-paper': ['#FFFFFF', '#FFFFFF'],
  'dock-paper-border': ['#DFDCEB', '#DFDCEB'],
  'dock-graphite': ['#343440', '#343440'],
  'dock-mark': ['#CFC9FF', '#CFC9FF'],
  'dock-mark-paper': ['#AAA0F2', '#AAA0F2'],

  // Switch track when off. Dark enough to read as a control on a card rather
  // than as a hairline, and light enough that the white thumb still shows.
  'switch-track': ['rgba(32,33,54,0.26)', 'rgba(255,255,255,0.24)'],
  'switch-track-hover': ['rgba(32,33,54,0.36)', 'rgba(255,255,255,0.34)'],
  // Thumb on the off state, so it stays visible on the tinted track.
  'switch-thumb': ['#FFFFFF', '#F2F1F7'],

  focus: ['rgba(103,89,232,0.45)', 'rgba(167,155,255,0.55)'],
  'scrollbar-thumb': ['rgba(32,33,54,0.16)', 'rgba(255,255,255,0.16)'],
  'scrollbar-thumb-active': ['rgba(32,33,54,0.32)', 'rgba(255,255,255,0.30)'],
} as const satisfies Record<string, Pair>;

export const shadowTokens = {
  // Resting card: barely lifted, with a light top edge for the glass look.
  card: [
    '0 1px 2px rgba(31,30,43,0.04), 0 6px 18px rgba(31,30,43,0.05), inset 0 1px 0 rgba(255,255,255,0.75)',
    '0 1px 2px rgba(0,0,0,0.30), 0 8px 24px rgba(0,0,0,0.22), inset 0 1px 0 rgba(255,255,255,0.05)',
  ],
  // Menus, popovers, toasts, dialogs.
  float: [
    '0 2px 6px rgba(31,30,43,0.06), 0 18px 48px rgba(31,30,43,0.16), inset 0 1px 0 rgba(255,255,255,0.8)',
    '0 2px 6px rgba(0,0,0,0.35), 0 22px 56px rgba(0,0,0,0.50), inset 0 1px 0 rgba(255,255,255,0.07)',
  ],
  accent: [
    '0 4px 12px rgba(103,89,232,0.28), inset 0 1px 0 rgba(255,255,255,0.22)',
    '0 4px 14px rgba(123,108,240,0.40), inset 0 1px 0 rgba(255,255,255,0.18)',
  ],
  // Primary button under the pointer: the glow widens as it lifts.
  accentHover: [
    '0 8px 22px rgba(103,89,232,0.34), inset 0 1px 0 rgba(255,255,255,0.28)',
    '0 8px 24px rgba(123,108,240,0.46), inset 0 1px 0 rgba(255,255,255,0.22)',
  ],
  // A switch thumb: small, tight, always legible against both track states.
  switchThumb: [
    '0 1px 2px rgba(20,18,40,0.22), 0 1px 1px rgba(20,18,40,0.10)',
    '0 1px 2px rgba(0,0,0,0.40), 0 1px 1px rgba(0,0,0,0.24)',
  ],
  none: ['none', 'none'],
} as const satisfies Record<string, Pair>;

/**
 * Overrides for the macOS desktop window, where the window itself is
 * transparent and AppKit draws the native sidebar material behind the web
 * view. Only background tokens change; everything drawn on top is the same.
 */
export const vibrancyTokens = {
  'bg-window': ['transparent', 'transparent'],
  'bg-canvas-gradient': ['none', 'none'],
  'bg-sidebar': ['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.025)'],
  'bg-content': ['rgba(248,247,252,0.80)', 'rgba(27,25,36,0.74)'],
} as const satisfies Partial<Record<keyof typeof colorTokens, Pair>>;

export type ColorToken = keyof typeof colorTokens;
export type ShadowToken = keyof typeof shadowTokens;

const declarations = (index: 0 | 1) =>
  [
    ...Object.entries(colorTokens).map(
      ([name, pair]) => `--lf-${name}: ${pair[index]};`,
    ),
    ...Object.entries(shadowTokens).map(
      ([name, pair]) => `--lf-shadow-${name}: ${pair[index]};`,
    ),
  ].join('\n  ');

/**
 * Light is the default, dark follows the system, and an explicit
 * `data-theme` on <html> (from the Appearance setting) overrides both.
 */
const vibrancyDeclarations = (index: 0 | 1) =>
  Object.entries(vibrancyTokens)
    .map(([name, pair]) => `--lf-${name}: ${pair[index]};`)
    .join('\n  ');

export const themeCss = (): string => `
:root, :root[data-theme="light"] {
  color-scheme: light;
  ${declarations(0)}
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    color-scheme: dark;
    ${declarations(1)}
  }
}
:root[data-theme="dark"] {
  color-scheme: dark;
  ${declarations(1)}
}
:root[data-vibrancy]:not([data-theme="dark"]) {
  ${vibrancyDeclarations(0)}
}
@media (prefers-color-scheme: dark) {
  :root[data-vibrancy]:not([data-theme="light"]) {
    ${vibrancyDeclarations(1)}
  }
}
:root[data-vibrancy][data-theme="dark"] {
  ${vibrancyDeclarations(1)}
}
`;
