import { StyleSheet } from 'react-native';
import { TITLEBAR_INSET, color, glass } from '../../theme';

/**
 * Layout styles that belong to the shell frame itself. Everything else that
 * used to live in one 200-line block has moved next to the component that
 * renders it (`layout/DesktopSidebar`, `layout/MobileNavigationBar`, ...).
 */
const styles = StyleSheet.create({
  appBackground: {
    backgroundColor: 'transparent',
    flex: 1,
    maxWidth: '100%',
    minWidth: 0,
    overflow: 'hidden',
    width: '100%',
  },
  appShell: {
    backgroundColor: 'transparent',
    flex: 1,
    flexDirection: 'row',
    maxWidth: '100%',
    minWidth: 0,
    width: '100%',
  },
  appShellHidden: {
    display: 'none',
  },
  fullPane: {
    flex: 1,
    minWidth: 0,
  },
  // The details pane is a frosted sheet over the canvas.
  // Route content. Padded clear of the traffic lights in the macOS window.
  contentPane: {
    backgroundColor: color.bgContent,
    paddingTop: TITLEBAR_INSET,
  },
  detailsPane: {
    ...glass.pane,
    paddingTop: TITLEBAR_INSET,
    flex: 1,
  },
});

export default styles;
