import { afterEach, describe, expect, jest, test } from '@jest/globals';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { act, cleanup, render } from '@testing-library/react-native';
import { navigationRef, openReport } from '../navigation/navigationRef';
import type { RootStackParamList, RouteName } from '../navigation/routes';

jest.mock('@/features/call', () => ({}));

const Stack = createNativeStackNavigator<RootStackParamList>();
const Empty = () => null;
const names: RouteName[] = ['login', 'home', 'support', 'reportLookup', 'reportHistory', 'callWaiting', 'call'];

async function startWith(...history: RouteName[]) {
  await render(
    <NavigationContainer ref={navigationRef} initialState={{ routes: history.map(name => ({ name })) }}>
      <Stack.Navigator>
        {names.map(name => <Stack.Screen key={name} name={name} component={Empty} />)}
      </Stack.Navigator>
    </NavigationContainer>,
  );
}
const history = () => navigationRef.getRootState()?.routes.map(({ name, params }) => [name, params]);

afterEach(async () => {
  await cleanup();
});

describe('openReport', () => {
  test.each([
    ['from the dashboard', ['home'], ['home']],
    ['in place of a finished call', ['home', 'support', 'call'], ['home', 'support']],
    ['in place of a call that was not answered', ['login', 'support', 'callWaiting'], ['login', 'support']],
    ['in the report screen that is already open', ['support', 'reportHistory'], ['support']],
    ['in the report screen under another one', ['support', 'reportHistory', 'home'], ['support']],
  ] satisfies [string, RouteName[], RouteName[]][])('opens %s', async (_where, before, below) => {
    // Arrange
    await startWith(...before);

    // Act
    await act(async () => openReport('reportHistory', 'TKT-1'));

    // Assert
    expect(history()).toEqual([...below.map(name => [name, undefined]), ['reportHistory', { ticketNumber: 'TKT-1' }]]);
  });
});
