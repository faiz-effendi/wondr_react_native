import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { cleanup, screen, userEvent } from '@testing-library/react-native';
import { useAuthStore } from '@/features/auth';
import { fakeCall } from '@/testing/callState';
import { renderScreen } from '@/testing/renderScreen';
import { currentRoute, navigationRef } from '../navigation/navigationRef';
import type { CallOrigin } from '@/features/call';
import type { RootStackParamList } from '../navigation/routes';
import { CallRoute } from '../navigation/routes/callRoutes';

const mockCall = fakeCall({ phase: 'ended' });
const mockResetToWelcome = jest.fn();
jest.mock('@/features/call', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return { useCall: () => mockCall, CallScreen: ({ onExit }: { onExit: () => void }) => <Text onPress={onExit}>Keluar</Text> };
});
jest.mock('../navigation/NavigationSession', () => ({ useNavigationSession: () => ({ resetToWelcome: mockResetToWelcome }) }));

const { setAuth } = useAuthStore.getState();
const Stack = createNativeStackNavigator<RootStackParamList>();
const Empty = () => null;

const openSummary = (origin: CallOrigin) => renderScreen(
  <NavigationContainer ref={navigationRef} initialState={{ routes: [{ name: 'support' }, { name: 'call', params: { origin } }] }}>
    <Stack.Navigator>
      <Stack.Screen name="support" component={Empty} />
      <Stack.Screen name="call" component={CallRoute} />
    </Stack.Navigator>
  </NavigationContainer>,
);

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(async () => {
  await cleanup();
  setAuth({ signedIn: false });
});

describe('leaving the summary of a call', () => {
  test.each([['guest', false], ['customer', true]] as const)(
    'as a %s goes to Bantuan and keeps waiting for a late report',
    async (origin, signedIn) => {
      // Arrange
      setAuth({ signedIn });
      const user = userEvent.setup();
      await openSummary(origin);

      // Act
      await user.press(screen.getByText('Keluar'));

      // Assert
      expect(currentRoute()).toBe('support');
      expect(mockCall.reset.mock.calls).toEqual([[{ keepCustomerTickets: true }]]);
    },
  );

  test('as a customer whose session has ended goes to the welcome screen', async () => {
    // Arrange
    const user = userEvent.setup();
    await openSummary('customer');

    // Act
    await user.press(screen.getByText('Keluar'));

    // Assert
    expect(mockResetToWelcome).toHaveBeenCalledTimes(1);
    expect(mockCall.reset).not.toHaveBeenCalled();
  });
});
