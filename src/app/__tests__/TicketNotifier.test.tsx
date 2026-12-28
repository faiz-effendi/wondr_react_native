import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { act, cleanup } from '@testing-library/react-native';
import { AppState } from 'react-native';
import type { AppStateStatus } from 'react-native';
import { useAuthStore } from '@/features/auth';
import type { CallOrigin, CallState } from '@/features/call';
import { reportKeys } from '@/features/report';
import { clearNotifications, showNotification } from '@/lib/device/notifications';
import { fakeCall } from '@/testing/callState';
import { renderScreen } from '@/testing/renderScreen';
import { ticketNumber } from '@/testing/reports';
import { currentRoute, openReport } from '../navigation/navigationRef';
import TicketNotifier from '../navigation/TicketNotifier';

let mockCall = fakeCall();
let mockTap: (data: Record<string, unknown>) => void = () => {};
const mockRequestSignIn = jest.fn();
jest.mock('@/features/call', () => ({ useCall: () => mockCall }));
jest.mock('../navigation/NavigationSession', () => ({ useNavigationSession: () => ({ requestReportSignIn: mockRequestSignIn }) }));
jest.mock('../navigation/navigationRef', () => ({ currentRoute: jest.fn(), openReport: jest.fn() }));
jest.mock('@/lib/device/notifications', () => ({
  showNotification: jest.fn(async () => undefined),
  clearNotifications: jest.fn(async () => undefined),
  onNotificationTap: (listener: typeof mockTap) => {
    mockTap = listener;
    return () => {};
  },
}));

const { setAuth } = useAuthStore.getState();
const route = jest.mocked(currentRoute);
const SUBJECT = 'Kartu tertelan';

async function start(state: Partial<CallState> = { phase: 'idle' }) {
  mockCall = fakeCall(state);
  mockCall.onTicket.mockReturnValue(() => {});
  return renderScreen(<TicketNotifier />);
}
const createReport = (origin: CallOrigin) =>
  mockCall.onTicket.mock.calls[0]?.[0]({ ticketNumber: ticketNumber(1), subject: SUBJECT }, origin);
const setAppState = (state: AppStateStatus) => { AppState.currentState = state; };

beforeEach(() => {
  setAuth({ signedIn: false });
  jest.clearAllMocks();
  route.mockReturnValue('support');
  setAppState('active');
});

afterEach(async () => {
  await cleanup();
  setAuth({ signedIn: false });
});

describe('a report the agent creates', () => {
  test('gives a notification with the number, but without the subject', async () => {
    // Arrange
    await start();

    // Act
    createReport('guest');

    // Assert
    expect(jest.mocked(showNotification).mock.calls).toEqual([[{
      id: ticketNumber(1),
      title: 'Laporan kamu sudah dibuat',
      body: `${ticketNumber(1)}. Ketuk untuk cek.`,
      data: { ticketNumber: ticketNumber(1), origin: 'guest' },
    }]]);
    expect(JSON.stringify(jest.mocked(showNotification).mock.calls)).not.toContain(SUBJECT);
  });

  test.each([
    ['active', 'call', 0],
    ['background', 'call', 1],
    ['active', 'home', 1],
    ['background', 'home', 1],
  ] as const)('with the app %s on %s gives %i notifications', async (appState, screen, count) => {
    // Arrange
    setAppState(appState);
    route.mockReturnValue(screen);
    await start();

    // Act
    createReport('guest');

    // Assert
    expect(showNotification).toHaveBeenCalledTimes(count);
  });

  test('of a customer also makes the report list load again', async () => {
    // Arrange
    setAuth({ signedIn: true });
    const { queryClient } = await start();
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');

    // Act
    createReport('customer');

    // Assert
    expect(showNotification).toHaveBeenCalledTimes(1);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: reportKeys.all });
  });

  test('of a customer whose session has ended gives none', async () => {
    // Arrange
    await start();

    // Act
    createReport('customer');

    // Assert
    expect(showNotification).not.toHaveBeenCalled();
  });
});

describe('a tap on the notification', () => {
  const tap = (origin: unknown, number: unknown = ticketNumber(1)) => act(async () => mockTap({ ticketNumber: number, origin }));

  test.each([
    ['guest', false, 'reportLookup'],
    ['guest', true, 'reportLookup'],
    ['customer', true, 'reportHistory'],
  ] as const)('for a %s report, signed in: %s, opens %s', async (origin, signedIn, screen) => {
    // Arrange
    setAuth({ signedIn });
    await start({ phase: 'ended' });

    // Act
    await tap(origin);

    // Assert
    expect(jest.mocked(openReport).mock.calls).toEqual([[screen, ticketNumber(1)]]);
    expect(mockCall.reset).toHaveBeenCalledWith({ keepCustomerTickets: true });
    expect(mockRequestSignIn).not.toHaveBeenCalled();
  });

  test('for a customer whose session has ended asks to sign in', async () => {
    // Arrange
    await start();

    // Act
    await tap('customer');

    // Assert
    expect(mockRequestSignIn).toHaveBeenCalledTimes(1);
    expect(openReport).not.toHaveBeenCalled();
  });

  test.each(['starting', 'active'] as const)('leaves the call alone while it is %s', async phase => {
    // Arrange
    await start({ phase });

    // Act
    await tap('guest');

    // Assert
    expect(openReport).not.toHaveBeenCalled();
    expect(mockCall.reset).not.toHaveBeenCalled();
  });

  test.each([
    ['guest', undefined],
    ['guest', 7],
    ['agent', ticketNumber(1)],
  ])('with data it does not know (%s, %s) does nothing', async (origin, number) => {
    // Arrange
    await start();

    // Act
    await act(async () => mockTap({ ticketNumber: number, origin }));

    // Assert
    expect(openReport).not.toHaveBeenCalled();
    expect(mockRequestSignIn).not.toHaveBeenCalled();
  });
});

describe('a session that starts or ends', () => {
  test('clears the notifications both times, and its end closes the waiting socket', async () => {
    // Arrange
    await start();

    // Act
    await act(async () => setAuth({ signedIn: true }));

    // Assert
    expect(clearNotifications).toHaveBeenCalledTimes(1);
    expect(mockCall.reset).not.toHaveBeenCalled();

    // Act
    await act(async () => setAuth({ signedIn: false }));

    // Assert
    expect(clearNotifications).toHaveBeenCalledTimes(2);
    expect(mockCall.reset.mock.calls).toEqual([[]]);
  });

  test('leaves a call on the screen alone', async () => {
    // Arrange
    setAuth({ signedIn: true });
    await start({ phase: 'active' });

    // Act
    await act(async () => setAuth({ signedIn: false }));

    // Assert
    expect(mockCall.reset).not.toHaveBeenCalled();
  });
});
