import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import { CallProvider } from './src/context/CallContext';
import AppNavigator from '@/navigation/AppNavigator';

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <CallProvider>
        <AppNavigator />
      </CallProvider>
    </SafeAreaProvider>
  );
}
