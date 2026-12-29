import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { act, cleanup, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { customerAuth, useAuthStore } from '@/features/auth';
import { failure, json, mockFetch, success } from '@/testing/fetch';
import { report, reportDetail, reportPage, ticketNumber } from '@/testing/reports';
import App from '../App';
import { currentRoute, navigationRef } from '../navigation/navigationRef';
import { queryClient } from '../queryClient';

// The whole app runs, only the phone and the servers are replaced.
const mockStorage = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  isAvailableAsync: async () => true,
  getItemAsync: async (key: string) => mockStorage.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => { mockStorage.set(key, value); },
  deleteItemAsync: async (key: string) => { mockStorage.delete(key); },
}));
// Without a phone there are no window metrics, and the app would wait for them.
jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual<typeof import('react-native-safe-area-context')>('react-native-safe-area-context'),
  initialWindowMetrics: { frame: { x: 0, y: 0, width: 360, height: 800 }, insets: { top: 0, right: 0, bottom: 0, left: 0 } },
}));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'fake-uuid' }));
jest.mock('expo-font', () => ({
  ...jest.requireActual<typeof import('expo-font')>('expo-font'),
  useFonts: () => [true, null],
}));
jest.mock('expo-local-authentication', () => ({
  SecurityLevel: { BIOMETRIC_STRONG: 3 },
  getEnrolledLevelAsync: async () => 0,
}));
let mockTap: ((response: unknown) => void) | undefined;
jest.mock('expo-notifications', () => ({
  getLastNotificationResponse: () => null,
  clearLastNotificationResponse: () => {},
  dismissAllNotificationsAsync: async () => {},
  addNotificationResponseReceivedListener: (listener: (response: unknown) => void) => {
    mockTap = listener;
    return { remove: () => { mockTap = undefined; } };
  },
}));
jest.mock('react-native-webview', () => ({ WebView: () => null }));
jest.mock('@/features/call/services/mediaEngine', () => ({ MediaEngine: class {} }));
jest.mock('@/features/call/services/audioRoute', () => ({ setSpeaker: () => {}, startCallAudio: () => {}, stopCallAudio: () => {} }));

/** Splash (1.3 seconds) and the first render of the app. */
const START = { timeout: 15_000 };
const CUSTOMER_A = '081200000000';
const CUSTOMER_B = '081200000001';
const SUBJECT_A = 'Laporan milik A';
const SUBJECT_B = 'Laporan milik B';

/** The access token names the customer, so the fake server knows whose reports to send. */
const tokenOf = (phone: string) => `access-${phone}`;
const session = (phone: string) => json({
  access_token: tokenOf(phone), refresh_token: `refresh-${phone}`, token_type: 'Bearer', expires_in: 900,
});

const server = { sessionEnded: false, delay: Promise.resolve() };
let fetchMock = mockFetch();

async function reply(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const path = String(input).replace(/^https:\/\/[^/]+/, '');
  if (path === '/wondr/auth/login') {
    const { phone }: { phone: string } = JSON.parse(String(init?.body));
    return session(phone);
  }
  if (path === '/wondr/auth/logout') return json({ revoked: true });
  if (path === '/wondr/auth/refresh') return failure(401);

  if (server.sessionEnded) return failure(401);
  const fromA = new Headers(init?.headers).get('Authorization') === `Bearer ${tokenOf(CUSTOMER_A)}`;
  const subject = fromA ? SUBJECT_A : SUBJECT_B;
  await server.delay;
  if (path.startsWith('/api/me/tickets?')) return success(reportPage(1, [report(fromA ? 1 : 2, subject)]));
  if (path.startsWith('/api/me/tickets/')) return success(reportDetail(fromA ? 1 : 2, subject));
  throw new Error(`Unexpected request: ${path}`);
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
type User = ReturnType<typeof userEvent.setup>;

async function openApp() {
  await render(<App />);
  await screen.findByRole('button', { name: 'Login' }, START);
}

async function signIn(user: User, phone: string) {
  await user.press(button('Login'));
  await user.type(screen.getByLabelText('Nomor HP'), phone);
  await user.clear(screen.getByLabelText('Kata sandi')); // the demo build fills it in
  await user.type(screen.getByLabelText('Kata sandi'), 'fake-password');
  await user.press(button('Masuk'));
  await screen.findByRole('button', { name: 'Log out' });
}

async function openReports(user: User) {
  await user.press(button('Help'));
  await user.press(button('Riwayat laporan'));
}

async function tapNotification(origin: 'customer' | 'guest') {
  // The app listens just after the first screen appears.
  await waitFor(() => expect(mockTap).toBeDefined());
  await act(async () => mockTap?.({ notification: { request: { content: { data: { ticketNumber: ticketNumber(1), origin } } } } }));
}

async function logOut(user: User) {
  await user.press(button('Log out'));
  await user.press(button('Keluar'));
  await screen.findByRole('button', { name: 'Login' });
}

beforeEach(() => {
  mockStorage.clear();
  server.sessionEnded = false;
  server.delay = Promise.resolve();
  fetchMock = mockFetch();
  fetchMock.mockImplementation(reply);
});

afterEach(async () => {
  await act(async () => { await customerAuth.signOut(); });
  await cleanup();
  queryClient.clear();
});

describe('the app', () => {
  test('from signing in to a report and logging out', async () => {
    // Arrange
    const user = userEvent.setup();
    await openApp();

    // Act: sign in
    await signIn(user, CUSTOMER_A);

    // Assert
    expect(currentRoute()).toBe('home');

    // Act: open a report
    await openReports(user);
    await user.press(await screen.findByRole('button', { name: new RegExp(`^${SUBJECT_A}`) }));

    // Assert
    expect(await screen.findByText('Progres penanganan')).toBeTruthy();

    // Act: go back to the dashboard
    await user.press(button('Kembali ke riwayat laporan'));
    await user.press(button('Kembali ke Bantuan'));
    await user.press(button('Kembali ke beranda'));

    // Assert
    expect(currentRoute()).toBe('home');

    // Act: log out
    await logOut(user);

    // Assert
    expect(currentRoute()).toBe('login');
    expect(navigationRef.canGoBack()).toBe(false);
    expect(useAuthStore.getState().getAuth().signedIn).toBe(false);
    expect(queryClient.getQueryCache().getAll()).toEqual([]);
  });

  test('a session that the server refuses ends at the sign-in form, with an empty cache', async () => {
    // Arrange
    const user = userEvent.setup();
    await openApp();
    await signIn(user, CUSTOMER_A);
    await openReports(user);
    const row = await screen.findByRole('button', { name: new RegExp(`^${SUBJECT_A}`) });
    server.sessionEnded = true;

    // Act
    await user.press(row);

    // Assert
    await waitFor(() => expect(currentRoute()).toBe('signIn'));
    expect(screen.getByLabelText('Kata sandi')).toBeTruthy();
    expect(screen.queryByText(SUBJECT_A)).toBeNull();
    expect(useAuthStore.getState().getAuth().signedIn).toBe(false);
    expect(queryClient.getQueryCache().getAll()).toEqual([]);
  });

  test('customer B never sees the reports of customer A, also while the server is slow', async () => {
    // Arrange
    const user = userEvent.setup();
    await openApp();
    await signIn(user, CUSTOMER_A);
    await openReports(user);
    await screen.findByText(SUBJECT_A);
    await user.press(button('Kembali ke Bantuan'));
    await user.press(button('Kembali ke beranda'));
    await logOut(user);
    let answer = () => {};
    server.delay = new Promise(resolve => { answer = resolve; });

    // Act
    await signIn(user, CUSTOMER_B);
    await openReports(user);

    // Assert
    expect(currentRoute()).toBe('reportHistory');
    expect(screen.queryByText(SUBJECT_A)).toBeNull();
    expect(screen.queryByText(SUBJECT_B)).toBeNull();

    // Act
    await act(async () => answer());

    // Assert
    expect(await screen.findByText(SUBJECT_B)).toBeTruthy();
    expect(screen.queryByText(SUBJECT_A)).toBeNull();
  });

  test('a tapped notification opens the report of the customer, and back leads to the dashboard', async () => {
    // Arrange
    const user = userEvent.setup();
    await openApp();
    await signIn(user, CUSTOMER_A);

    // Act
    await tapNotification('customer');

    // Assert
    expect(currentRoute()).toBe('reportHistory');
    expect(await screen.findByText('Progres penanganan')).toBeTruthy();

    // Act
    await user.press(button('Kembali ke riwayat laporan'));
    await user.press(button('Kembali ke Bantuan'));
    await user.press(button('Kembali ke beranda'));

    // Assert
    expect(currentRoute()).toBe('home');
  });

  test('a tapped notification of a customer whose session has ended leads to the sign-in form', async () => {
    // Arrange
    await openApp();

    // Act
    await tapNotification('customer');

    // Assert
    expect(currentRoute()).toBe('signIn');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('a guest without an account can open Bantuan, but no report history', async () => {
    // Arrange
    const user = userEvent.setup();
    await openApp();

    // Act
    await user.press(button('Bantuan'));

    // Assert
    expect(currentRoute()).toBe('support');
    expect(button('Cek laporan')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Riwayat laporan' })).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
