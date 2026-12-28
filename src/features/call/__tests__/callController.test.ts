import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { ApiError } from '@/lib/http/httpClient';
import type { CallerCall, CallerLocation, CallSessionResponse, CallStatus, QueuePosition, RealtimeSession, StartCallResponse } from '../api/types';
import { CallController } from '../services/callController';
import type { ActiveCall } from '../services/activeCallStore';
import type { MicPermission } from '../services/micPermission';

type Handler = (payload: unknown) => void;

// One entry per connect(): its handlers by event, and whether it is still open.
interface FakeSocket { open: boolean; handlers: Map<string, Set<Handler>>; getToken: () => string }
/** What Socket.IO reports about the connection itself. */
const mockConnection = {
  up: true,
  changed: (_connected: boolean, _reason?: string) => {},
  refused: (_code: string, _retryAfterSec?: number) => {},
  reconnect: jest.fn(),
};
const mockRequest = jest.fn<(event: string, payload: object) => Promise<unknown>>();
const mockStartCall = jest.fn<(token: string) => Promise<StartCallResponse>>();
const mockRenew = jest.fn<(uuid: string, token: string) => Promise<CallSessionResponse>>();
const mockQueuePosition = jest.fn<() => Promise<QueuePosition>>();
const mockCancel = jest.fn<(uuid: string) => Promise<CallerCall>>();
const mockLoadActiveCall = jest.fn<() => Promise<ActiveCall | null>>();
const mockResync = jest.fn();
const mockSockets: FakeSocket[] = [];
const mockHangUp = jest.fn<() => Promise<unknown>>();
const mockFindLocation = jest.fn<() => Promise<CallerLocation>>();
const mockShareLocation = jest.fn<(...args: unknown[]) => Promise<unknown>>();
let mockCalls = 0;
let mockMic: MicPermission = 'granted';

const mockCall = (uuid: string, status: CallStatus): CallerCall => ({
  uuid, status, callReason: 'GENERAL', verificationStatus: 'UNVERIFIED', queuedAt: '', answeredAt: null, endedAt: null,
});
const mockSession: RealtimeSession = {
  callToken: 'fake-call-token', expiresAt: '', signalingPath: '/ws', iceServers: [],
  iceExpiresAt: '', reconnect: { graceSec: 45, retryDelaysMs: [2000] },
};

jest.mock('../services/signalingClient', () => ({
  SignalingClient: class {
    private socket: FakeSocket | null = null;
    get isConnected() { return this.socket !== null && mockConnection.up; }
    connect(_path: string, getToken: () => string) {
      this.socket = { open: true, handlers: new Map(), getToken };
      mockSockets.push(this.socket);
    }
    on(event: string, handler: Handler) {
      const { socket } = this;
      const handlers = socket?.handlers.get(event) ?? new Set<Handler>();
      socket?.handlers.set(event, handlers.add(handler));
      return () => { handlers.delete(handler); };
    }
    onConnectionChange(handler: typeof mockConnection.changed) { mockConnection.changed = handler; return () => undefined; }
    onConnectError(handler: typeof mockConnection.refused) { mockConnection.refused = handler; return () => undefined; }
    request(event: string, payload: object) { return mockRequest(event, payload); }
    reconnect() { mockConnection.reconnect(); }
    disconnect() {
      if (this.socket) this.socket.open = false;
      this.socket = null;
    }
  },
}));
jest.mock('../services/mediaEngine', () => ({
  MediaEngine: class { start() {} close() {} setMuted() {} setIceServers() {} resync() { mockResync(); } },
}));
jest.mock('../services/audioRoute', () => ({ setSpeaker: () => {}, startCallAudio: () => {}, stopCallAudio: () => {} }));
jest.mock('../services/micPermission', () => ({ requestMicPermission: async () => mockMic }));
jest.mock('../services/callerLocation', () => ({ findCallerLocation: () => mockFindLocation() }));
jest.mock('../services/activeCallStore', () => ({
  loadActiveCall: () => mockLoadActiveCall(), saveActiveCall: async () => {}, clearActiveCall: async () => {},
}));
jest.mock('@/lib/device/deviceId', () => ({ getDeviceId: async () => 'wondr-android-test' }));
jest.mock('../api/guestApi', () => ({ startGuestSession: async () => ({ token: 'fake-guest-token' }) }));
jest.mock('../api/callApi', () => ({
  startCall: (token: string) => mockStartCall(token),
  renewCallSession: (uuid: string, token: string) => mockRenew(uuid, token),
  getQueuePosition: () => mockQueuePosition(),
  hangUpCall: () => mockHangUp(),
  cancelCall: (uuid: string) => mockCancel(uuid),
  shareLocation: (...args: unknown[]) => mockShareLocation(...args),
}));

const location: CallerLocation = { latitude: -6.2, longitude: 106.8, accuracy: 12.5, capturedAt: '2026-01-01T00:00:00.000Z' };
const ticket = (n: number) => ({ ticketNumber: `TKT-00000000-${String(n).padStart(4, '0')}`, subject: 'Contoh' });

let controller = new CallController();
const onTicket = jest.fn();
const state = () => controller.getSnapshot();

/** The server sends an event on a socket, by default on the newest one. A closed socket receives nothing. */
function send(event: string, payload: unknown, socket = mockSockets[mockSockets.length - 1]) {
  if (socket?.open) socket.handlers.get(event)?.forEach(handler => handler(payload));
}
const sendStatus = (status: CallStatus) => send('call_state', mockCall(`call-${mockCalls}`, status));
const openSockets = () => mockSockets.filter(socket => socket.open).length;

const callAsGuest = () => controller.startGuestCall('GENERAL', 'GIVEN');
const callAsCustomer = () => controller.startCustomerCall('GENERAL', async () => 'fake-customer-token', 'GIVEN');
async function finishCall(call = callAsGuest) {
  await call();
  sendStatus('ONGOING');
  sendStatus('ENDED');
}

beforeEach(() => {
  jest.useFakeTimers();
  // An hour, so a test only sees a renewal when it asks for one.
  mockSession.expiresAt = new Date(Date.now() + 3_600_000).toISOString();
  mockSession.iceExpiresAt = mockSession.expiresAt;
  mockSockets.length = 0;
  mockCalls = 0;
  mockMic = 'granted';
  mockConnection.up = true;
  mockConnection.reconnect.mockReset();
  mockRequest.mockReset().mockResolvedValue(null);
  mockStartCall.mockReset().mockImplementation(async () => ({ ...mockCall(`call-${mockCalls += 1}`, 'QUEUED'), session: mockSession }));
  mockRenew.mockReset().mockImplementation(async uuid => ({ call: mockCall(uuid, 'ONGOING'), session: { ...mockSession, callToken: 'renewed-call-token' } }));
  mockQueuePosition.mockReset();
  mockCancel.mockReset().mockImplementation(async uuid => mockCall(uuid, 'CANCELLED'));
  mockLoadActiveCall.mockReset().mockResolvedValue(null);
  mockResync.mockReset();
  mockHangUp.mockReset();
  mockFindLocation.mockReset().mockResolvedValue(location);
  mockShareLocation.mockReset().mockResolvedValue({ sharedAt: '' });
  onTicket.mockReset();
  controller = new CallController();
  controller.onTicket(onTicket);
});

afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

describe('a guest call without the microphone', () => {
  test.each([
    ['denied', 'Izin mikrofon dibutuhkan untuk menelepon CS.'],
    ['blocked', 'Izinkan mikrofon di Pengaturan HP, lalu coba lagi.'],
  ] as const)('is not placed when it is %s, and says what to do', async (mic, errorMessage) => {
    // Arrange
    mockMic = mic;

    // Act
    await callAsGuest();

    // Assert
    expect(state()).toMatchObject({ phase: 'ended', call: null, errorMessage });
    expect(mockCalls).toBe(0);

    // Act
    mockMic = 'granted';
    await callAsGuest();

    // Assert
    expect(state()).toMatchObject({ phase: 'active', errorMessage: null });
  });
});

describe("the caller's location", () => {
  const flush = () => jest.advanceTimersByTimeAsync(0);

  test.each([['guest', callAsGuest], ['customer', callAsCustomer]])('is sent once for a %s call, with the call token', async (_who, call) => {
    // Arrange
    await call();
    await flush();
    sendStatus('ONGOING');

    // Act
    await flush();

    // Assert
    expect(mockShareLocation.mock.calls).toEqual([['call-1', 'fake-call-token', location]]);
  });

  test('does not hold up the call while it is being found', async () => {
    // Arrange
    let found = (_location: CallerLocation) => {};
    mockFindLocation.mockReturnValue(new Promise(resolve => { found = resolve; }));
    await callAsGuest();

    // Act
    sendStatus('ONGOING');

    // Assert
    expect(state()).toMatchObject({ phase: 'active', call: { status: 'ONGOING' } });
    expect(mockShareLocation).not.toHaveBeenCalled();

    // Act
    found(location);
    await flush();

    // Assert
    expect(mockShareLocation).toHaveBeenCalledTimes(1);
  });

  test('changes nothing in the call when it cannot be found or sent', async () => {
    // Arrange
    mockFindLocation.mockRejectedValueOnce(new Error('no permission'));
    await callAsGuest();

    // Act
    await flush();

    // Assert
    expect(mockShareLocation).not.toHaveBeenCalled();
    expect(state()).toMatchObject({ phase: 'active', errorMessage: null });

    // Arrange
    controller.reset();
    mockShareLocation.mockRejectedValueOnce(new Error('timeout'));

    // Act
    await callAsGuest();
    await flush();

    // Assert
    expect(mockShareLocation).toHaveBeenCalledTimes(1);
    expect(state()).toMatchObject({ phase: 'active', errorMessage: null });
  });

  test.each([
    ['cancelled', () => controller.cancel()],
    ['left', async () => controller.reset()],
    ['left for a new call without location', async () => {
      controller.reset();
      mockFindLocation.mockRejectedValueOnce(new Error('no permission'));
      await callAsGuest();
    }],
    ['ended', async () => sendStatus('ENDED')],
  ])('is not sent when it is found after the call was %s', async (_how, leave) => {
    // Arrange
    let found = (_location: CallerLocation) => {};
    mockFindLocation.mockReturnValueOnce(new Promise(resolve => { found = resolve; }));
    await callAsGuest();

    // Act
    const leaving = leave();
    found(location);
    await leaving;
    await flush();

    // Assert
    expect(mockShareLocation).not.toHaveBeenCalled();
  });
});

describe('the report of a guest call', () => {
  test('is reported and shown when it arrives during the call', async () => {
    // Arrange
    await callAsGuest();
    sendStatus('ONGOING');

    // Act
    send('ticket_created', ticket(1));

    // Assert
    expect(onTicket.mock.calls).toEqual([[ticket(1), 'guest']]);
    expect(state()).toMatchObject({ phase: 'active', ticket: ticket(1) });
  });

  test('is reported and shown when it arrives on the ended screen, each one once', async () => {
    // Arrange
    await finishCall();
    send('ticket_created', ticket(1));

    // Act
    send('ticket_created', ticket(2));

    // Assert
    expect(onTicket.mock.calls).toEqual([[ticket(1), 'guest'], [ticket(2), 'guest']]);
    expect(state()).toMatchObject({ phase: 'ended', ticket: ticket(2) });
  });

  test('is still reported after the guest left the ended screen, without changing the state', async () => {
    // Arrange
    await finishCall();
    controller.reset();
    controller.reset();

    // Act
    send('ticket_created', ticket(1));

    // Assert
    expect(onTicket.mock.calls).toEqual([[ticket(1), 'guest']]);
    expect(state()).toMatchObject({ phase: 'idle', call: null, ticket: null });
    expect(mockSockets[0]?.getToken()).toBe('fake-call-token');
  });

  test('is not reported to a listener that was removed', async () => {
    // Arrange
    const other = jest.fn();
    controller.onTicket(other)();
    await finishCall();

    // Act
    send('ticket_created', ticket(1));

    // Assert
    expect(other).not.toHaveBeenCalled();
  });
});

describe('leaving the ended screen of a guest call', () => {
  test('ignores every other event', async () => {
    // Arrange
    await finishCall();
    controller.reset();
    const before = state();
    sendStatus('ONGOING');

    // Act
    send('card_blocked', { last4: '0000' });

    // Assert
    expect(state()).toBe(before);
  });

  test('closes the socket and drops its token 60 seconds after the call', async () => {
    // Arrange
    await finishCall();
    jest.advanceTimersByTime(20_000);
    controller.reset();

    // Act
    jest.advanceTimersByTime(39_000);

    // Assert
    expect(openSockets()).toBe(1);

    // Act
    jest.advanceTimersByTime(1_000);

    // Assert
    expect(openSockets()).toBe(0);
    expect(mockSockets[0]?.getToken()).toBe('');
  });

  test('closes the old socket when the guest calls again, and the timer leaves the new one open', async () => {
    // Arrange
    await finishCall();
    controller.reset();

    // Act
    await callAsGuest();

    // Assert
    expect(mockSockets.map(socket => socket.open)).toEqual([false, true]);

    // Act
    jest.advanceTimersByTime(60_000);

    // Assert
    expect(openSockets()).toBe(1);

    // Act
    send('ticket_created', ticket(2));

    // Assert
    expect(onTicket.mock.calls).toEqual([[ticket(2), 'guest']]);
  });
});

describe('leaving in other cases', () => {
  test('closes the socket at once while waiting', async () => {
    // Arrange
    await callAsGuest();

    // Act
    controller.reset();

    // Assert
    expect(openSockets()).toBe(0);
  });

  test('closes the socket at once after a customer call, for example when the customer logs out', async () => {
    // Arrange
    await finishCall(callAsCustomer);

    // Act
    controller.reset();

    // Assert
    expect(openSockets()).toBe(0);
  });
});

describe('leaving the ended screen of a customer call with keepCustomerTickets', () => {
  const leave = () => controller.reset({ keepCustomerTickets: true });

  test('still reports what the agent creates, as a customer report', async () => {
    // Arrange
    await finishCall(callAsCustomer);
    leave();

    // Act
    send('ticket_created', ticket(1));

    // Assert
    expect(onTicket.mock.calls).toEqual([[ticket(1), 'customer']]);
    expect(state()).toMatchObject({ phase: 'idle', ticket: null });
  });

  test('closes the socket 60 seconds after the call', async () => {
    // Arrange
    await finishCall(callAsCustomer);
    leave();

    // Act
    jest.advanceTimersByTime(60_000);

    // Assert
    expect(openSockets()).toBe(0);
  });

  test('closes the socket when the session ends before that', async () => {
    // Arrange
    await finishCall(callAsCustomer);
    leave();
    expect(openSockets()).toBe(1);

    // Act
    controller.reset();

    // Assert
    expect(openSockets()).toBe(0);
  });
});

describe('a hang-up answer that comes after the socket reported the end', () => {
  async function hangUpThenEnd() {
    let answer = { resolve: (_call: unknown) => {}, reject: (_err: Error) => {} };
    mockHangUp.mockReturnValue(new Promise((resolve, reject) => { answer = { resolve, reject }; }));
    await callAsGuest();
    sendStatus('ONGOING');
    const done = controller.hangUp();
    sendStatus('ENDED');
    return { ...answer, done };
  }

  test('does not bring back a call the guest already left', async () => {
    // Arrange
    const { resolve, done } = await hangUpThenEnd();
    controller.reset();

    // Act
    resolve(mockCall('call-1', 'ENDED'));
    await done;

    // Assert
    expect(state().phase).toBe('idle');
  });

  test('keeps waiting for the report when the request failed', async () => {
    // Arrange
    const { reject, done } = await hangUpThenEnd();
    reject(new Error('timeout'));
    await done;

    // Act
    send('ticket_created', ticket(1));

    // Assert
    expect(onTicket.mock.calls).toEqual([[ticket(1), 'guest']]);
    expect(state()).toMatchObject({ phase: 'ended', errorMessage: null });
  });
});

describe('starting while another call is still active', () => {
  const conflict = () => new ApiError(409, 'CONFLICT', 'Busy', { activeCallUuid: 'call-7' });
  const stored = (uuid: string) => ({ uuid, callToken: 'stored-token', expiresAt: '2099-01-01T00:00:00.000Z' });

  test('a guest goes back to the call this phone still knows', async () => {
    // Arrange
    mockStartCall.mockRejectedValue(conflict());
    mockLoadActiveCall.mockResolvedValue(stored('call-7'));

    // Act
    await callAsGuest();

    // Assert
    expect(mockRenew.mock.calls).toEqual([['call-7', 'stored-token']]);
    expect(state()).toMatchObject({ phase: 'active', call: { uuid: 'call-7', status: 'ONGOING' } });
  });

  test.each([['no call', null], ['another call', stored('call-8')]])('a guest whose phone knows %s is told to wait', async (_what, call) => {
    // Arrange
    mockStartCall.mockRejectedValue(conflict());
    mockLoadActiveCall.mockResolvedValue(call);

    // Act
    await callAsGuest();

    // Assert
    expect(mockRenew).not.toHaveBeenCalled();
    expect(state()).toMatchObject({
      phase: 'ended', call: null, errorMessage: 'Masih ada panggilan aktif dari perangkat ini. Coba lagi beberapa saat lagi.',
    });
  });

  test('a customer goes back to it with the access token', async () => {
    // Arrange
    mockStartCall.mockRejectedValue(conflict());

    // Act
    await callAsCustomer();

    // Assert
    expect(mockRenew.mock.calls).toEqual([['call-7', 'fake-customer-token']]);
    expect(state()).toMatchObject({ phase: 'active', call: { uuid: 'call-7' } });
  });
});

describe('an access token that the server refuses', () => {
  const refused = () => new ApiError(401, 'UNAUTHORIZED', 'Refused');
  const getToken = jest.fn<(rejectedToken?: string) => Promise<string>>();

  beforeEach(() => {
    getToken.mockReset().mockResolvedValueOnce('old-token').mockResolvedValueOnce('new-token');
  });

  test('is renewed once, and the call starts', async () => {
    // Arrange
    mockStartCall.mockRejectedValueOnce(refused());

    // Act
    await controller.startCustomerCall('GENERAL', getToken, 'GIVEN');

    // Assert
    expect(getToken.mock.calls).toEqual([[], ['old-token']]);
    expect(mockStartCall.mock.calls).toEqual([['old-token'], ['new-token']]);
    expect(state().phase).toBe('active');
  });

  test('asks the customer to sign in again when the new one is refused too', async () => {
    // Arrange
    mockStartCall.mockRejectedValue(refused());

    // Act
    await controller.startCustomerCall('GENERAL', getToken, 'GIVEN');

    // Assert
    expect(mockStartCall).toHaveBeenCalledTimes(2);
    expect(state()).toMatchObject({
      phase: 'ended', errorMessage: 'Sesi login tidak dapat digunakan. Masuk kembali untuk menelepon CS.',
    });
  });
});

describe('the consent for the recording', () => {
  const prompt = { textVersion: '1', textBody: 'Contoh', textHash: 'fake-hash', nonce: 'fake-nonce' };
  const flush = () => jest.advanceTimersByTimeAsync(0);

  test('given before the call is sent once the agent answers, without asking again', async () => {
    // Arrange
    await callAsGuest();
    expect(mockRequest).not.toHaveBeenCalled();
    sendStatus('ONGOING');

    // Act
    send('consent_prompt', prompt);
    await flush();

    // Assert
    expect(mockRequest).toHaveBeenCalledTimes(1);
    expect(mockRequest).toHaveBeenCalledWith('consent', expect.objectContaining({ callUuid: 'call-1', decision: 'GIVEN', textVersion: '1', nonce: 'fake-nonce' }));
    expect(state().consentPrompt).toBeNull();
  });

  test('is asked for during the call when sending it failed', async () => {
    // Arrange
    mockRequest.mockRejectedValueOnce(new Error('timeout'));
    await callAsGuest();
    sendStatus('ONGOING');

    // Act
    send('consent_prompt', prompt);
    await flush();

    // Assert
    expect(state().consentPrompt).toEqual(prompt);

    // Act
    await controller.answerConsent('DECLINED');

    // Assert
    expect(mockRequest).toHaveBeenLastCalledWith('consent', expect.objectContaining({ decision: 'DECLINED' }));
    expect(state()).toMatchObject({ phase: 'active', consentPrompt: null });
  });
});

describe('ending the call yourself', () => {
  test('cancels a call that is still waiting', async () => {
    // Arrange
    await callAsGuest();

    // Act
    await controller.cancel();

    // Assert
    expect(mockCancel.mock.calls).toEqual([['call-1']]);
    expect(state()).toMatchObject({ phase: 'ended', ending: false, call: { status: 'CANCELLED' } });
  });

  test('keeps waiting and says why when cancelling failed', async () => {
    // Arrange
    mockCancel.mockRejectedValue(new ApiError(500, 'HTTP_500', 'Refused'));
    await callAsGuest();

    // Act
    await controller.cancel();

    // Assert
    expect(state()).toMatchObject({ phase: 'active', ending: false, errorMessage: 'Layanan CS sedang gangguan. Coba lagi nanti.' });
  });

  test('still ends on the phone when the server cannot be reached', async () => {
    // Arrange
    mockHangUp.mockRejectedValue(new Error('timeout'));
    await callAsGuest();
    sendStatus('ONGOING');

    // Act
    await controller.hangUp();

    // Assert
    expect(state()).toMatchObject({ phase: 'ended', errorMessage: 'Panggilan diakhiri dari perangkatmu.' });
    expect(openSockets()).toBe(0);
  });
});

describe('a lost connection', () => {
  function loseConnection(reason: string) {
    mockConnection.up = false;
    mockConnection.changed(false, reason);
  }

  test('while waiting, the place in the queue is asked every 10 seconds', async () => {
    // Arrange
    mockQueuePosition.mockResolvedValue({ status: 'QUEUED', position: 3 });
    await callAsGuest();

    // Act
    loseConnection('transport close');
    await jest.advanceTimersByTimeAsync(10_000);

    // Assert
    expect(state().queuePosition).toBe(3);

    // Act
    mockConnection.up = true;
    mockConnection.changed(true);
    await jest.advanceTimersByTimeAsync(30_000);

    // Assert
    expect(mockQueuePosition).toHaveBeenCalledTimes(1);
  });

  test('closed by the server is opened again, and the audio is restored', async () => {
    // Arrange
    await callAsGuest();
    sendStatus('ONGOING');

    // Act
    loseConnection('io server disconnect');
    jest.advanceTimersByTime(2000);

    // Assert
    expect(mockConnection.reconnect).toHaveBeenCalledTimes(1);

    // Act
    mockConnection.up = true;
    mockConnection.changed(true);

    // Assert
    expect(mockResync).toHaveBeenCalledTimes(1);
  });

  test('refused because of an old call token is tried once more with a new token', async () => {
    // Arrange
    await callAsGuest();
    sendStatus('ONGOING');

    // Act
    mockConnection.refused('UNAUTHORIZED');
    mockConnection.refused('UNAUTHORIZED');
    await jest.advanceTimersByTimeAsync(0);

    // Assert
    expect(mockRenew.mock.calls).toEqual([['call-1', 'fake-call-token']]);
    expect(mockSockets[0]?.getToken()).toBe('renewed-call-token');
    expect(mockConnection.reconnect).toHaveBeenCalledTimes(1);
  });

  test('refused because of too many attempts waits as long as the server asks', async () => {
    // Arrange
    await callAsGuest();

    // Act
    mockConnection.refused('RATE_LIMITED', 5);

    // Assert
    expect(state().errorMessage).toBe('Terlalu banyak percobaan koneksi. Menunggu sebentar…');

    // Act
    jest.advanceTimersByTime(5000);

    // Assert
    expect(state().errorMessage).toBeNull();
    expect(mockConnection.reconnect).toHaveBeenCalledTimes(1);
  });
});

test('the call token is renewed 2 minutes before it expires', async () => {
  // Arrange
  const expiresAt = new Date(Date.now() + 600_000).toISOString();
  mockStartCall.mockResolvedValue({ ...mockCall('call-1', 'QUEUED'), session: { ...mockSession, expiresAt } });
  await callAsGuest();

  // Act
  await jest.advanceTimersByTimeAsync(479_000);

  // Assert
  expect(mockRenew).not.toHaveBeenCalled();

  // Act
  await jest.advanceTimersByTimeAsync(1_000);

  // Assert
  expect(mockRenew.mock.calls).toEqual([['call-1', 'fake-call-token']]);
});
