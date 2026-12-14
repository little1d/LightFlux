import { Platform } from 'react-native';

import { installTheme } from '../theme';
import { DESKTOP_LAYOUT_BREAKPOINT } from './layout';

// Premium cross-platform UI stack. Latin and CJK are paired so every desktop
// platform resolves to its refined native faces:
//   macOS  -> SF Pro + PingFang SC
//   Windows -> Segoe UI + Microsoft YaHei
//   Linux  -> system sans + Noto Sans CJK
// PingFang SC is listed explicitly (and weights are capped at 600 elsewhere) so
// Chinese never falls back to the heavy Heiti face that 800/900 would trigger.
const FONT_STACK =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", ' +
  '"Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", Helvetica, ' +
  'Arial, "Noto Sans CJK SC", sans-serif';

const BASE_CSS = `
html, body, #root { background: var(--lf-bg-canvas-gradient) fixed, var(--lf-bg-window); color: var(--lf-text-primary); }
html, body, #root {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
  font-family: ${FONT_STACK};
}
html, body { overscroll-behavior: none; }

/*
 * macOS WebKit with "always show scrollbars" (or any mouse attached) ignores
 * React Native Web's scrollbar-width: none and paints the heavy legacy bar.
 * Draw a thin floating thumb instead: invisible at rest, faint while the pane
 * is hovered, firmer under the pointer. No track, no corner square. Leave
 * scrollbar-width/scrollbar-color unset, since Chromium lets those override
 * these rules.
 */
::-webkit-scrollbar { width: 10px; height: 10px; background: transparent; }
::-webkit-scrollbar-track, ::-webkit-scrollbar-corner { background: transparent; }
::-webkit-scrollbar-thumb {
  background-color: transparent;
  background-clip: content-box;
  border: 3px solid transparent;
  border-radius: 999px;
  min-height: 36px;
}
*:hover::-webkit-scrollbar-thumb { background-color: var(--lf-scrollbar-thumb); }
::-webkit-scrollbar-thumb:hover,
::-webkit-scrollbar-thumb:active { background-color: var(--lf-scrollbar-thumb-active); }
/*
 * Shared Button motion (components/ui/Button.tsx). The button lifts a pixel
 * under the pointer while a streak of light sweeps across its glass, and
 * squeezes slightly when pressed. Transform-only, so it stays on the GPU.
 */
[data-lf-button] {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  transition: transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1),
    background-color 180ms ease, box-shadow 220ms ease, border-color 180ms ease;
}
[data-lf-button]::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background: linear-gradient(105deg, transparent 30%, var(--lf-button-sheen) 50%, transparent 70%);
  transform: translateX(-130%);
  transition: transform 650ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
[data-lf-button="primary"]::after {
  background: linear-gradient(105deg, transparent 30%, var(--lf-button-sheen-accent) 50%, transparent 70%);
}
[data-lf-button]:not([aria-disabled="true"]):hover { transform: translateY(-1px); }
[data-lf-button]:not([aria-disabled="true"]):hover::after { transform: translateX(130%); }
[data-lf-button]:not([aria-disabled="true"]):active {
  transform: translateY(0) scale(0.97);
  transition-duration: 80ms;
}
[data-lf-button][aria-disabled="true"] { cursor: default; }
@media (prefers-reduced-motion: reduce) {
  [data-lf-button], [data-lf-button]::after { transition: none; }
  [data-lf-button]::after { display: none; }
}
/*
 * Settings switch (components/settings/SettingsSwitch.tsx): the track fades
 * between colors and the thumb slides with a slight overshoot. Keyboard focus
 * draws a ring as a box-shadow so it never shifts the thumb.
 */
[data-lf-switch] {
  cursor: pointer;
  outline: none !important;
  transition: background-color 180ms ease, box-shadow 140ms ease, opacity 140ms ease;
}
[data-lf-switch]:focus-visible { box-shadow: 0 0 0 3px var(--lf-focus); }
[data-lf-switch] > div {
  transition: transform 220ms cubic-bezier(0.3, 1.4, 0.5, 1);
}
[data-lf-switch][aria-disabled="true"] { cursor: default; }
@media (prefers-reduced-motion: reduce) {
  [data-lf-switch], [data-lf-switch] > div { transition: none; }
}
@keyframes lf-poem-reveal {
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: translateY(0); }
}
/*
 * View change: the incoming page fades in and lifts a few pixels. Short and
 * transform-only, and skipped when the system asks for reduced motion.
 */
[data-lf-page] {
  animation: lf-page-in 190ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes lf-page-in {
  from { opacity: 0; transform: translateY(5px); }
  to { opacity: 1; transform: translateY(0); }
}
@media (prefers-reduced-motion: reduce) {
  [data-lf-page] { animation: none; }
}
/*
 * Board drag: the column under the pointer gets an accent outline so the drop
 * target is unambiguous. Set from the pointer handler, not React state, so
 * moving across columns does not re-render the board.
 */
[data-lf-board-column] {
  transition: outline-color 120ms ease;
  outline: 2px solid transparent;
  outline-offset: -2px;
}
[data-lf-board-column][data-lf-board-over] {
  outline-color: var(--lf-accent);
  box-shadow: 0 0 0 3px var(--lf-accent-soft);
}
@media (prefers-reduced-motion: reduce) {
  [data-lf-board-column] { transition: none; }
}
/*
 * Board cards lift under the pointer. The styles themselves come from React
 * state; the transition keeps the lift smooth and the drag cursor honest.
 */
[data-lf-board-card] {
  transition: transform 140ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 140ms ease, border-color 140ms ease, background-color 140ms ease;
}
[data-lf-board-card]:active { cursor: grabbing; }
@media (prefers-reduced-motion: reduce) {
  [data-lf-board-card] { transition: none; }
}
/*
 * Task rows: the "more" button fades out at rest so a list of rows reads as
 * titles, and comes back when the pointer or keyboard is on that row. The
 * button keeps its space, so nothing shifts.
 */
@media (min-width: ${DESKTOP_LAYOUT_BREAKPOINT}px) {
  [data-lf-task-row] [data-lf-more] {
    opacity: 0;
    transition: opacity 120ms ease;
  }
  [data-lf-task-row]:hover [data-lf-more],
  [data-lf-task-row]:focus-within [data-lf-more] {
    opacity: 1;
  }
}
@media (prefers-reduced-motion: reduce) {
  [data-lf-task-row] [data-lf-more] { transition: none; }
}
`;

// Runs synchronously when imported at the top of the layout, before the app
// paints, so there is no flash of the previous default/heavy type. This sets the
// baseline stack and font smoothing only; React Native Web applies each
// element's own family (icon glyphs, statistics monospace) through atomic
// classes, which a universal rule would otherwise clobber. Each OS pairs its
// premium Latin + CJK faces via this stack/system fallback, and weights are
// capped at 600 elsewhere so Chinese renders real PingFang/YaHei/Noto cuts
// rather than a synthesized heavy face.
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  installTheme();
  const existing = document.querySelector('style[data-lightflux-base]');
  if (!existing) {
    const style = document.createElement('style');
    style.setAttribute('data-lightflux-base', '');
    style.textContent = BASE_CSS;
    document.head.appendChild(style);
  }
}
