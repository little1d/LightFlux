// Side-effect imports the old `index.ts` entry used to run before mounting the
// app. The expo-router entry (`expo-router/entry`) replaced that file, so these
// must live at the top of the root layout. `config/nativewind` sets NativeWind's
// web output to 'native'; without it every `className` silently no-ops on Web
// and flex layouts (sidebar row, flex-1 fill) collapse.
import '../config/focusStyles';
import '../config/nativewind';
import '../config/webBaseStyles';

import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppShellView } from '../components/layout/appShell/AppShellView';
import { useAppShellController } from '../components/layout/appShell/useAppShellController';
import styles from '../components/layout/appShellStyles';
import { ConfirmationProvider } from '../components/ui/ConfirmationProvider';
import { ToastProvider } from '../components/ui/ToastProvider';
import { TodoProvider } from '../store/todoLifecycle';

// The shell itself lives in components/layout/appShell: a controller hook for
// state and behaviour, and a view for the tree it draws.
const AppShell = () => <AppShellView model={useAppShellController()} />;

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      {/*
        expo-router mounts through wrapper <div>s that have no background, unlike
        the old registerRootComponent root. Where app content does not fully
        cover the viewport (e.g. below a short list) the transparent stack lets
        the browser's default canvas show through — which composites to black
        under a dark OS color-scheme. This full-fill canvas backdrop guarantees
        the app background instead of black.
      */}
      <View style={styles.appBackground}>
        <TodoProvider>
          <ConfirmationProvider>
            <ToastProvider>
              <AppShell />
            </ToastProvider>
          </ConfirmationProvider>
        </TodoProvider>
      </View>
    </SafeAreaProvider>
  );
}
