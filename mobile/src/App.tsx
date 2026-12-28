import {
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { useEffect } from 'react';
import { StatusBar, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ApiError } from './api/client';
import { CelebrationHost, ToastHost } from './components/Overlays';
import { UpdateScreen } from './features/update/UpdateScreen';
import { RootNavigator } from './navigation/RootNavigator';
import { syncReminders } from './lib/reminders';
import { useUpdateCheck } from './lib/useUpdateCheck';
import { useSession } from './store/session';
import { useTheme } from './theme';
import { restoreAppearance } from './theme/appearance';

const queryClient = new QueryClient({
  queryCache: new QueryCache(),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Do not retry what the server refused on purpose.
      retry: (count, error) =>
        !(
          error instanceof ApiError &&
          error.status >= 400 &&
          error.status < 500
        ) && count < 2,
    },
  },
});

// However a session ends, the next person on this phone must not see its data or get its reminders.
useSession.subscribe((now, before) => {
  if (before.status === 'signedIn' && now.status === 'signedOut') {
    queryClient.clear();
    syncReminders([], 'PKR');
  }
});

export default function App() {
  const { isDark } = useTheme();
  const restore = useSession(s => s.restore);
  const mustUpdate = useUpdateCheck();

  useEffect(() => {
    // The splash stays until the session is read, so the colours are right from the first screen.
    restoreAppearance()
      .catch(() => undefined)
      .finally(restore);
  }, [restore]);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
          {mustUpdate ? (
            <UpdateScreen />
          ) : (
            <>
              <RootNavigator />
              <CelebrationHost />
            </>
          )}
          <ToastHost />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
