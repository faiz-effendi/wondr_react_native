import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import { API_BASE_URL } from '@/lib/config/env';
import type { AckResult } from '../types';

export class SignalingError extends Error {
  code: string;

  constructor(code: string, message?: string) {
    super(message ?? code);
    this.name = 'SignalingError';
    this.code = code;
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isAckResult(value: unknown): value is AckResult<unknown> {
  return isObject(value) && typeof value.ok === 'boolean';
}

/** Thin Socket.IO wrapper for the call socket (`/ws/signaling`). Never logs tokens. */
export class SignalingClient {
  private socket: Socket | null = null;
  private connectionHandlers = new Set<(connected: boolean, reason?: string) => void>();
  private connectErrorHandlers = new Set<(code: string, retryAfterSec?: number) => void>();

  get isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  connect(signalingPath: string, getToken: () => string, reconnectDelaysMs: number[]): void {
    this.disconnect();
    const socket = io(API_BASE_URL, {
      path: signalingPath,
      transports: ['websocket'],
      // A function, so every reconnect handshake uses the latest (renewed) call token.
      auth: cb => cb({ token: getToken() }),
      reconnection: true,
      reconnectionDelay: reconnectDelaysMs[0] ?? 2000,
      reconnectionDelayMax: reconnectDelaysMs[reconnectDelaysMs.length - 1] ?? 10000,
    });

    socket.on('connect', () => this.connectionHandlers.forEach(handler => handler(true)));
    // reason 'io server disconnect': the server closed the socket and Socket.IO will not retry on its own.
    socket.on('disconnect', reason => this.connectionHandlers.forEach(handler => handler(false, reason)));
    socket.on('connect_error', (err: unknown) => {
      let code = 'INTERNAL_ERROR';
      let retryAfterSec: number | undefined;
      if (isObject(err) && isObject(err.data)) {
        if (typeof err.data.code === 'string') code = err.data.code;
        if (typeof err.data.retryAfterSec === 'number') retryAfterSec = err.data.retryAfterSec;
      }
      this.connectErrorHandlers.forEach(handler => handler(code, retryAfterSec));
    });

    this.socket = socket;
  }

  async request<T>(event: string, payload: object, timeoutMs = 10000): Promise<T> {
    const socket = this.socket;
    if (!socket) throw new SignalingError('NOT_CONNECTED', 'Signaling socket is not connected');

    let result: unknown;
    try {
      result = await socket.timeout(timeoutMs).emitWithAck(event, payload);
    } catch {
      throw new SignalingError('TIMEOUT', `No ack for ${event}`);
    }

    if (!isAckResult(result)) throw new SignalingError('BAD_ACK', `Malformed ack for ${event}`);
    if (!result.ok) throw new SignalingError(result.error.code, result.error.message);
    return result.data as T;
  }

  on<T>(event: string, handler: (payload: T) => void): () => void {
    const socket = this.socket;
    if (!socket) return () => {};
    socket.on(event, handler);
    return () => {
      socket.off(event, handler);
    };
  }

  onConnectionChange(handler: (connected: boolean, reason?: string) => void): () => void {
    this.connectionHandlers.add(handler);
    return () => {
      this.connectionHandlers.delete(handler);
    };
  }

  onConnectError(handler: (code: string, retryAfterSec?: number) => void): () => void {
    this.connectErrorHandlers.add(handler);
    return () => {
      this.connectErrorHandlers.delete(handler);
    };
  }

  /** Socket.IO does not auto-retry after a server-side handshake rejection (e.g. UNAUTHORIZED); call this after fixing the cause. */
  reconnect(): void {
    if (this.socket && !this.socket.connected) this.socket.connect();
  }

  disconnect(): void {
    if (!this.socket) return;
    this.socket.removeAllListeners();
    this.socket.disconnect();
    this.socket = null;
  }
}
