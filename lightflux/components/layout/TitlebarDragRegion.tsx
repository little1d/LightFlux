import { createElement } from 'react';

import { TITLEBAR_INSET } from '../../theme';

/**
 * The macOS window hides its title bar and lets content run underneath, so
 * this strip stands in for it: drag to move the window, double-click to zoom.
 * Tauri handles both for any element with `data-tauri-drag-region`. Content
 * below is inset by the same height, so the strip never covers a control.
 */
const TitlebarDragRegion = () =>
  createElement('div', {
    'aria-hidden': true,
    'data-tauri-drag-region': '',
    style: {
      height: TITLEBAR_INSET,
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0,
      zIndex: 90,
    },
  });

export default TitlebarDragRegion;
