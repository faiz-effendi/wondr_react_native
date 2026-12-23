import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { CallerCall, CallStatus, RealtimeSession } from '../api/types';
import { CallController } from '../services/callController';
import type { MicPermission } from '../services/micPermission';

type Handler = (payload: unknown) => void;

// One entry per connect(): its handlers by event, and whether it is still open.
interface FakeSocket { open: boolean; handlers: Map<string, Set<Handler>>; getToken: () => string }
const mockSockets: FakeSocket[] = [];
const mockHangUp = jest.fn<() => Promise<unknown>>();
let mockCalls = 0;
let mockMic: MicPermission = 'granted';

const mockCall = (uuid: string, status: CallStatus): CallerCall => ({
  uuid, status, callReason: 'GENERAL', verificationStatus: 'UNVERIFIED', queuedAt: '', answeredAt: null, endedAt: null,
});
const mockSession: RealtimeSession = {
  callToken: 'fake-call-token', expiresAt: '2099-01-01T00:00:00.000Z', signalingPath: '/ws', iceServers: [],
  iceExpiresAt: '2099-01-01T00:00:00.000Z', reconnect: { graceSec: 45, retryDelaysMs: [2000] },
};

jest.mock('../services/signalingClient', () => ({
  SignalingClient: class {
    private socket: FakeSocket | null = null;
    get isConnected() { return this.socket !== null; }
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
    onConnectionChange() { return () => undefined; }
    onConnectError() { return () => undefined; }
    disconnect() {
      if (this.socket) this.socket.open = false;
      this.socket = null;
    }
  },
}));
jest.mock('../services/mediaEngine', () => ({
  MediaEngine: class { start() {} close() {} setMuted() {} },
}));
jest.mock('../services/audioRoute', () => ({ setSpeaker: () => {}, startCallAudio: () => {}, stopCallAudio: () => {} }));
jest.mock('../services/micPermission', () => ({ requestMicPermission: async () => mockMic }));
jest.mock('../services/activeCallStore', () => ({
  loadActiveCall: async () => null, saveActiveCall: async () => {}, clearActiveCall: async () => {},
}));
jest.mock('@/lib/device/deviceId', () => ({ getDeviceId: async () => 'wondr-android-test' }));
jest.mock('../api/guestApi', () => ({ startGuestSession: async () => ({ token: 'fake-guest-token' }) }));
jest.mock('../api/callApi', () => ({
  startCall: async () => ({ ...mockCall(`call-${mockCalls += 1}`, 'QUEUED'), session: mockSession }),
  hangUpCall: () => mockHangUp(),
}));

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
  mockSockets.length = 0;
  mockCalls = 0;
  mockMic = 'granted';
  mockHangUp.mockReset();
  onTicket.mockReset();
  controller = new CallController();
  controller.onGuestTicket(onTicket);
});

afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

describe('a guest call without the microphone', () => {
  it.each([
    ['denied', 'Izin mikrofon dibutuhkan untuk menelepon CS.'],
    ['blocked', 'Izinkan mikrofon di Pengaturan HP, lalu coba lagi.'],
  ] as const)('is not placed when it is %s, and says what to do', async (mic, errorMessage) => {
    mockMic = mic;
    await callAsGuest();
    expect(state()).toMatchObject({ phase: 'ended', call: null, errorMessage });
    expect(mockCalls).toBe(0);

    mockMic = 'granted';
    await callAsGuest();
    expect(state()).toMatchObject({ phase: 'active', errorMessage: null });
  });
});

describe('the report of a guest call', () => {
  it('is reported and shown when it arrives during the call', async () => {
    await callAsGuest();
    sendStatus('ONGOING');
    send('ticket_created', ticket(1));
    expect(onTicket.mock.calls).toEqual([[ticket(1)]]);
    expect(state()).toMatchObject({ phase: 'active', ticket: ticket(1) });
  });

  it('is reported and shown when it arrives on the ended screen, each one once', async () => {
    await finishCall();
    send('ticket_created', ticket(1));
    send('ticket_created', ticket(2));
    expect(onTicket.mock.calls).toEqual([[ticket(1)], [ticket(2)]]);
    expect(state()).toMatchObject({ phase: 'ended', ticket: ticket(2) });
  });

  it('is still reported after the guest left the ended screen, without changing the state', async () => {
    await finishCall();
    controller.reset();
    controller.reset();
    send('ticket_created', ticket(1));
    expect(onTicket.mock.calls).toEqual([[ticket(1)]]);
    expect(state()).toMatchObject({ phase: 'idle', call: null, ticket: null });
    expect(mockSockets[0]?.getToken()).toBe('fake-call-token');
  });

  it('is not reported to a listener that was removed', async () => {
    const other = jest.fn();
    controller.onGuestTicket(other)();
    await finishCall();
    send('ticket_created', ticket(1));
    expect(other).not.toHaveBeenCalled();
  });
});

describe('leaving the ended screen of a guest call', () => {
  it('ignores every other event', async () => {
    await finishCall();
    controller.reset();
    const before = state();
    sendStatus('ONGOING');
    send('card_blocked', { last4: '0000' });
    expect(state()).toBe(before);
  });

  it('closes the socket and drops its token 60 seconds after the call', async () => {
    await finishCall();
    jest.advanceTimersByTime(20_000);
    controller.reset();
    jest.advanceTimersByTime(39_000);
    expect(openSockets()).toBe(1);
    jest.advanceTimersByTime(1_000);
    expect(openSockets()).toBe(0);
    expect(mockSockets[0]?.getToken()).toBe('');
  });

  it('closes the old socket when the guest calls again, and the timer leaves the new one open', async () => {
    await finishCall();
    controller.reset();
    await callAsGuest();
    expect(mockSockets.map(socket => socket.open)).toEqual([false, true]);
    jest.advanceTimersByTime(60_000);
    expect(openSockets()).toBe(1);
    send('ticket_created', ticket(2));
    expect(onTicket.mock.calls).toEqual([[ticket(2)]]);
  });
});

describe('leaving in other cases', () => {
  it('closes the socket at once while waiting', async () => {
    await callAsGuest();
    controller.reset();
    expect(openSockets()).toBe(0);
  });

  it('closes the socket at once after a customer call, whose reports are never passed on', async () => {
    await finishCall(callAsCustomer);
    send('ticket_created', ticket(1));
    expect(state().ticket).toEqual(ticket(1));
    controller.reset();
    expect(openSockets()).toBe(0);
    expect(onTicket).not.toHaveBeenCalled();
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

  it('does not bring back a call the guest already left', async () => {
    const { resolve, done } = await hangUpThenEnd();
    controller.reset();
    resolve(mockCall('call-1', 'ENDED'));
    await done;
    expect(state().phase).toBe('idle');
  });

  it('keeps waiting for the report when the request failed', async () => {
    const { reject, done } = await hangUpThenEnd();
    reject(new Error('timeout'));
    await done;
    send('ticket_created', ticket(1));
    expect(onTicket.mock.calls).toEqual([[ticket(1)]]);
    expect(state()).toMatchObject({ phase: 'ended', errorMessage: null });
  });
});
