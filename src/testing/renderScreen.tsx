import type { ReactElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const metrics = {
  frame: { x: 0, y: 0, width: 360, height: 800 },
  insets: { top: 0, right: 0, bottom: 0, left: 0 },
};

/** Renders a screen or component inside the providers of App.tsx, with an empty query cache of its own. */
export async function renderScreen(screen: ReactElement) {
  // Without a gcTime no timer stays behind after the test.
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } },
  });
  const result = await render(screen, {
    wrapper: ({ children }) => (
      <GestureHandlerRootView>
        <SafeAreaProvider initialMetrics={metrics}>
          <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    ),
  });
  return { ...result, queryClient };
}
