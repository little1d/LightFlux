import { StyleSheet } from 'react-native';
import { color } from '../../theme';

/**
 * Layout styles that belong to the shell frame itself. Everything else that
 * used to live in one 200-line block has moved next to the component that
 * renders it (`layout/DesktopSidebar`, `layout/MobileNavigationBar`, ...).
 */
const styles = StyleSheet.create({
  appBackground: {
    backgroundColor: color.bgCanvas,
    flex: 1,
    maxWidth: '100%',
    minWidth: 0,
    overflow: 'hidden',
    width: '100%',
  },
  appShell: {
    backgroundColor: color.bgCanvas,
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
  detailsPane: {
    backgroundColor: color.surfaceSolid,
    flex: 1,
  },
});

export default styles;
