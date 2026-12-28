import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { io } from 'socket.io-client';
import { SignalingClient } from '../services/signalingClient';

type Handler = (payload?: unknown) => void;

const mockSocket = {
  connected: false,
  handlers: new Map<string, Set<Handler>>(),
  on: (event: string, handler: Handler) => {
    mockSocket.handlers.set(event, (mockSocket.handlers.get(event) ?? new Set<Handler>()).add(handler));
  },
  off: (event: string, handler: Handler) => { mockSocket.handlers.get(event)?.delete(handler); },
  removeAllListeners: () => { mockSocket.handlers.clear(); },
  timeout: jest.fn((_ms: number) => ({ emitWithAck: mockSocket.emitWithAck })),
  emitWithAck: jest.fn<(event: string, payload: object) => Promise<unknown>>(),
  connect: jest.fn(),
  disconnect: jest.fn(),
};
jest.mock('socket.io-client', () => ({ io: jest.fn(() => mockSocket) }));

interface SocketOptions { auth: (send: (auth: object) => void) => void }

let client = new SignalingClient();
let token = 'first-token';
const receive = (event: string, payload?: unknown) => mockSocket.handlers.get(event)?.forEach(handler => handler(payload));

beforeEach(() => {
  jest.clearAllMocks();
  mockSocket.handlers.clear();
  mockSocket.connected = false;
  token = 'first-token';
  client = new SignalingClient();
  client.connect('/ws/signaling', () => token, [2000, 5000]);
});

describe('connecting', () => {
  test('uses the path and the waiting times of the session', () => {
    // Assert
    expect(jest.mocked(io).mock.calls[0]?.[1]).toMatchObject({
      path: '/ws/signaling', reconnectionDelay: 2000, reconnectionDelayMax: 5000,
    });
  });

  test('sends the newest token at every handshake', () => {
    // Arrange
    const options = jest.mocked(io).mock.calls[0]?.[1] as unknown as SocketOptions;
    const send = jest.fn();
    options.auth(send);

    // Act
    token = 'second-token';
    options.auth(send);

    // Assert
    expect(send.mock.calls).toEqual([[{ token: 'first-token' }], [{ token: 'second-token' }]]);
  });

  test('reports a connection that comes and goes, until the listener is removed', () => {
    // Arrange
    const listener = jest.fn();
    const remove = client.onConnectionChange(listener);

    // Act
    receive('connect');
    receive('disconnect', 'transport close');
    remove();
    receive('connect');

    // Assert
    expect(listener.mock.calls).toEqual([[true], [false, 'transport close']]);
  });

  test('reports why the server refused the connection', () => {
    // Arrange
    const listener = jest.fn();
    client.onConnectError(listener);

    // Act
    receive('connect_error', { data: { code: 'RATE_LIMITED', retryAfterSec: 5 } });
    receive('connect_error', new Error('websocket error'));

    // Assert
    expect(listener.mock.calls).toEqual([['RATE_LIMITED', 5], ['INTERNAL_ERROR', undefined]]);
  });
});

describe('a request', () => {
  test('gives the data of the answer', async () => {
    // Arrange
    mockSocket.emitWithAck.mockResolvedValue({ ok: true, data: { a: 1 } });

    // Act
    const answer = await client.request('join', { b: 2 });

    // Assert
    expect(answer).toEqual({ a: 1 });
    expect(mockSocket.emitWithAck).toHaveBeenCalledWith('join', { b: 2 });
  });

  test('fails with the code of the server', async () => {
    // Arrange
    mockSocket.emitWithAck.mockResolvedValue({ ok: false, error: { code: 'FORBIDDEN', message: 'Refused' } });

    // Act & Assert
    await expect(client.request('join', {})).rejects.toMatchObject({ name: 'SignalingError', code: 'FORBIDDEN' });
  });

  test('fails with BAD_ACK for an answer it does not know', async () => {
    // Arrange
    mockSocket.emitWithAck.mockResolvedValue('hello');

    // Act & Assert
    await expect(client.request('join', {})).rejects.toMatchObject({ code: 'BAD_ACK' });
  });

  test('fails with TIMEOUT without an answer', async () => {
    // Arrange
    mockSocket.emitWithAck.mockRejectedValue(new Error('operation has timed out'));

    // Act & Assert
    await expect(client.request('join', {}, 500)).rejects.toMatchObject({ code: 'TIMEOUT' });
    expect(mockSocket.timeout).toHaveBeenCalledWith(500);
  });

  test('fails with NOT_CONNECTED after disconnecting', async () => {
    // Arrange
    client.disconnect();

    // Act & Assert
    await expect(client.request('join', {})).rejects.toMatchObject({ code: 'NOT_CONNECTED' });
  });
});

describe('events', () => {
  test('reach a listener until it is removed', () => {
    // Arrange
    const listener = jest.fn();
    const remove = client.on('call_state', listener);

    // Act
    receive('call_state', 'first');
    remove();
    receive('call_state', 'second');

    // Assert
    expect(listener.mock.calls).toEqual([['first']]);
  });

  test('no longer arrive after disconnecting', () => {
    // Arrange
    const listener = jest.fn();
    client.on('call_state', listener);

    // Act
    client.disconnect();
    receive('call_state');

    // Assert
    expect(mockSocket.disconnect).toHaveBeenCalledTimes(1);
    expect(listener).not.toHaveBeenCalled();
    expect(client.isConnected).toBe(false);
  });
});

test('reconnects only when the connection is gone', () => {
  // Arrange
  mockSocket.connected = true;

  // Act
  client.reconnect();

  // Assert
  expect(mockSocket.connect).not.toHaveBeenCalled();

  // Act
  mockSocket.connected = false;
  client.reconnect();

  // Assert
  expect(mockSocket.connect).toHaveBeenCalledTimes(1);
});
