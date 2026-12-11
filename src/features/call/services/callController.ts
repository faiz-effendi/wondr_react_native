import { Platform } from 'react-native';
import { cancelCall, getQueuePosition, hangUpCall, renewCallSession, startCall } from '../api/callApi';
import { toUserMessage } from '../api/errorMessages';
import { startGuestSession } from '../api/guestApi';
import { ApiError } from '@/lib/http/httpClient';
import { TERMINAL_STATUSES } from '../api/types';
import type { CallerCall, CallReason, CallSessionResponse, CallStatus, RealtimeSession } from '../api/types';
import { getDeviceId } from '@/lib/device/deviceId';
import { clearActiveCall, loadActiveCall, saveActiveCall } from './activeCallStore';
import { setSpeaker, startCallAudio, stopCallAudio } from './audioRoute';
import { MediaEngine } from './mediaEngine';
import { ensureMicPermission } from './micPermission';
import { SignalingClient } from './signalingClient';
import type {
  CallState,
  CardBlockedEvent,
  ConsentDecision,
  ConsentPromptEvent,
  PeerConnectionEvent,
  QueuePositionEvent,
  TicketCreatedEvent,
} from '../types';

const QUEUE_POLL_MS = 10000;
const WRAP_UP_SOCKET_MS = 60000;
const RENEW_BEFORE_MS = 120000;
const MIN_RENEW_DELAY_MS = 5000;

const initialState: CallState = {
  phase: 'idle',
  reason: null,
  call: null,
  queuePosition: null,
  mediaState: 'idle',
  candidateType: null,
  agentConnection: null,
  muted: false,
  speakerOn: false,
  ending: false,
  endedByMe: false,
  answeredLocalAt: null,
  endedLocalAt: null,
  consentPrompt: null,
  cardBlocked: null,
  ticket: null,
  errorMessage: null,
};

const isTerminal = (status: CallStatus) => TERMINAL_STATUSES.includes(status);
const isWaiting = (status: CallStatus | undefined) => status === 'QUEUED' || status === 'RINGING';

function readActiveCallUuid(err: ApiError): string | null {
  const { details } = err;
  if (typeof details !== 'object' || details === null) return null;
  const uuid: unknown = Reflect.get(details, 'activeCallUuid');
  return typeof uuid === 'string' ? uuid : null;
}

/**
 * Owns the whole caller-side call lifecycle (REST + signaling + media) and exposes it as an
 * external store for useSyncExternalStore. Public methods are arrow properties so they stay bound.
 */
export class CallController {
  private state: CallState = initialState;
  private listeners = new Set<() => void>();

  private generation = 0;
  private starting = false;
  private cancelRequested = false;
  private callToken: string | null = null;
  private session: RealtimeSession | null = null;
  private signaling = new SignalingClient();
  private media: MediaEngine | null = null;
  private socketUnsubscribers: (() => void)[] = [];
  private audioStarted = false;
  private authRetryUsed = false;
  /** The call socket dropped while the call was active; the next connect is a rejoin. */
  private signalingLost = false;

  private renewTimer: ReturnType<typeof setTimeout> | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private wrapUpTimer: ReturnType<typeof setTimeout> | null = null;
  private manualReconnectTimer: ReturnType<typeof setTimeout> | null = null;

  // ---- external store ------------------------------------------------------

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): CallState => this.state;

  private setState(patch: Partial<CallState>): void {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach(listener => listener());
  }

  // ---- public actions ------------------------------------------------------

  startGuestCall = async (callReason: CallReason): Promise<void> => {
    if (this.starting || this.state.phase === 'starting' || this.state.phase === 'active') return;
    this.starting = true;
    this.releaseEverything();
    const gen = this.generation;
    this.cancelRequested = false;
    this.state = { ...initialState, phase: 'starting', reason: callReason };
    this.setState({});

    try {
      if (!(await ensureMicPermission())) {
        if (gen === this.generation) this.setState({ phase: 'ended', errorMessage: 'Izin mikrofon dibutuhkan untuk menelepon CS.' });
        return;
      }
      if (gen !== this.generation) return;

      const deviceId = await getDeviceId();
      // Backend d6bcac2: a guest is identified by the device only; no name or phone is collected.
      const guest = await startGuestSession({ deviceId });
      if (gen !== this.generation) return;

      let result: CallSessionResponse;
      try {
        const { session, ...call } = await startCall(guest.token, { callReason });
        result = { call, session };
      } catch (err) {
        const rejoined = await this.tryRejoin(err);
        if (!rejoined) throw err;
        result = rejoined;
      }

      if (gen !== this.generation) {
        // The user left while the call was being created: do not leave it queued on the server.
        void cancelCall(result.call.uuid, result.session.callToken).catch(() => undefined);
        return;
      }
      this.adoptSession(result.call, result.session);
    } catch (err) {
      if (gen === this.generation) this.setState({ phase: 'ended', errorMessage: toUserMessage(err) });
    } finally {
      this.starting = false;
    }
  };

  cancel = async (): Promise<void> => {
    if (this.state.phase === 'starting') {
      this.cancelRequested = true;
      this.setState({ ending: true });
      return;
    }
    const { call, ending } = this.state;
    const token = this.callToken;
    if (!call || !token || ending || !isWaiting(call.status)) return;

    this.setState({ ending: true, errorMessage: null });
    try {
      this.applyCall(await cancelCall(call.uuid, token));
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) await this.reconcile();
      else this.setState({ errorMessage: toUserMessage(err) });
    } finally {
      if (this.state.phase !== 'ended') this.setState({ ending: false });
    }
  };

  hangUp = async (): Promise<void> => {
    const { call, ending } = this.state;
    const token = this.callToken;
    if (!call || !token || ending || call.status !== 'ONGOING') return;

    // Set before the request: the socket's call_state ENDED can arrive before the REST response.
    this.setState({ ending: true, endedByMe: true });
    try {
      this.applyCall(await hangUpCall(call.uuid, token));
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        this.setState({ endedByMe: false, ending: false });
        await this.reconcile();
        return;
      }
      // A failed hang-up does not prove the call ended; release locally, the server fails it after the grace period.
      this.teardown();
      this.disconnectSignaling();
      this.setState({
        phase: 'ended',
        ending: false,
        endedLocalAt: Date.now(),
        consentPrompt: null,
        errorMessage: 'Panggilan diakhiri dari perangkatmu.',
      });
    }
  };

  setMuted = (muted: boolean): void => {
    this.media?.setMuted(muted);
    this.setState({ muted });
  };

  toggleSpeaker = (): void => {
    const speakerOn = !this.state.speakerOn;
    setSpeaker(speakerOn);
    this.setState({ speakerOn });
  };

  answerConsent = async (decision: ConsentDecision): Promise<void> => {
    const { consentPrompt, call } = this.state;
    if (!consentPrompt || !call) return;
    this.setState({ consentPrompt: null });
    try {
      await this.signaling.request('consent', {
        callUuid: call.uuid,
        decision,
        textVersion: consentPrompt.textVersion,
        nonce: consentPrompt.nonce,
        deviceInfo: `${Platform.OS} ${String(Platform.Version)}`,
      });
    } catch {
      // Consent never blocks the call.
    }
  };

  reset = (): void => {
    this.releaseEverything();
    this.cancelRequested = false;
    this.state = initialState;
    this.setState({});
  };

  // ---- session & signaling --------------------------------------------------

  private async tryRejoin(err: unknown): Promise<CallSessionResponse | null> {
    if (!(err instanceof ApiError) || err.status !== 409) return null;
    const activeUuid = readActiveCallUuid(err);
    const stored = await loadActiveCall();
    if (!activeUuid || !stored || stored.uuid !== activeUuid) return null;
    try {
      return await renewCallSession(stored.uuid, stored.callToken);
    } catch {
      return null;
    }
  }

  private adoptSession(call: CallerCall, session: RealtimeSession): void {
    this.callToken = session.callToken;
    this.session = session;
    void saveActiveCall({ uuid: call.uuid, callToken: session.callToken, expiresAt: session.expiresAt }).catch(() => undefined);
    this.scheduleRenewal();
    this.setState({ phase: 'active', call });
    this.connectSignaling(session);
    this.applyCall(call);

    if (this.cancelRequested) {
      this.cancelRequested = false;
      this.setState({ ending: false });
      void this.cancel();
    }
  }

  private connectSignaling(session: RealtimeSession): void {
    this.disconnectSignaling();
    this.media = new MediaEngine(this.signaling, (mediaState, candidateType) => {
      this.setState({ mediaState, candidateType: candidateType ?? this.state.candidateType });
    });
    this.signaling.connect(session.signalingPath, () => this.callToken ?? '', session.reconnect.retryDelaysMs);

    const s = this.signaling;
    this.socketUnsubscribers = [
      s.on<CallerCall>('call_state', call => this.applyCall(call)),
      s.on<QueuePositionEvent>('queue_position', ({ position }) => this.setState({ queuePosition: position })),
      s.on<ConsentPromptEvent>('consent_prompt', prompt => this.setState({ consentPrompt: prompt })),
      s.on('consent_recorded', () => this.setState({ consentPrompt: null })),
      s.on<PeerConnectionEvent>('peer_connection', event => this.handlePeerConnection(event)),
      s.on<CardBlockedEvent>('card_blocked', event => this.setState({ cardBlocked: event })),
      s.on<TicketCreatedEvent>('ticket_created', event => this.setState({ ticket: event })),
      s.on('server_shutdown', () => {
        if (this.state.call?.status === 'ONGOING') this.setState({ mediaState: 'reconnecting' });
      }),
      s.onConnectionChange((connected, reason) => this.handleConnectionChange(connected, reason)),
      s.onConnectError((code, retryAfterSec) => void this.handleConnectError(code, retryAfterSec)),
    ];
  }

  /**
   * Our side reconnecting. The server keeps the call for a 45 s grace and keeps our SFU transports, replays call_state on
   * join, but never replays producer_ready; MediaEngine.resync() reuses healthy transports, restarts ICE or rebuilds, and
   * consumes the agent again.
   */
  private handleConnectionChange(connected: boolean, reason?: string): void {
    if (connected) {
      this.stopPolling();
      this.clearManualReconnect();
      this.authRetryUsed = false;
      const rejoined = this.signalingLost;
      this.signalingLost = false;
      if ((rejoined || this.state.mediaState === 'failed') && this.state.call?.status === 'ONGOING' && this.session) {
        void this.media?.resync(this.session.iceServers);
      }
      return;
    }
    if (this.state.phase !== 'active') return;
    this.signalingLost = true;
    if (isWaiting(this.state.call?.status)) this.startPolling();
    if (reason === 'io server disconnect') this.scheduleManualReconnect();
  }

  /** Socket.IO does not retry a disconnect the server made (e.g. a planned restart); retry while the grace lasts. */
  private scheduleManualReconnect(): void {
    this.clearManualReconnect();
    const delay = this.session?.reconnect.retryDelaysMs[0] ?? 2000;
    this.manualReconnectTimer = setTimeout(() => {
      this.manualReconnectTimer = null;
      if (this.state.phase === 'active' && !this.signaling.isConnected) this.signaling.reconnect();
    }, delay);
  }

  private clearManualReconnect(): void {
    if (this.manualReconnectTimer) clearTimeout(this.manualReconnectTimer);
    this.manualReconnectTimer = null;
  }

  /**
   * The agent's side reconnecting. While it is away the screen shows the agentConnection note. When it is back with
   * media, it may have rebuilt its transports and producer (the server then silently closed our consumer), so consume
   * its current producer; producer_ready covers this too, but only if our socket was up when it was sent.
   */
  private handlePeerConnection(event: PeerConnectionEvent): void {
    if (event.role !== 'AGENT') return;
    const previous = this.state.agentConnection;
    this.setState({ agentConnection: event });
    const wasDown = previous !== null && (previous.signaling === 'DISCONNECTED' || previous.media === 'DISCONNECTED');
    const isBack = event.signaling === 'CONNECTED' && event.media === 'CONNECTED';
    if (wasDown && isBack && this.state.call?.status === 'ONGOING') this.media?.refreshAgentAudio();
  }

  private async handleConnectError(code: string, retryAfterSec?: number): Promise<void> {
    if (this.state.phase !== 'active') return;
    if (isWaiting(this.state.call?.status)) this.startPolling();

    if (code === 'UNAUTHORIZED' && !this.authRetryUsed) {
      this.authRetryUsed = true;
      if (await this.renewSession()) this.signaling.reconnect();
    } else if (code === 'NOT_FOUND' || code === 'CONFLICT') {
      await this.reconcile();
    } else if (code === 'RATE_LIMITED') {
      this.setState({ errorMessage: 'Terlalu banyak percobaan koneksi. Menunggu sebentar…' });
      setTimeout(() => {
        if (this.state.phase === 'active') {
          this.setState({ errorMessage: null });
          this.signaling.reconnect();
        }
      }, (retryAfterSec ?? 10) * 1000);
    }
  }

  private disconnectSignaling(): void {
    if (this.wrapUpTimer) clearTimeout(this.wrapUpTimer);
    this.wrapUpTimer = null;
    this.clearManualReconnect();
    this.signalingLost = false;
    this.socketUnsubscribers.forEach(unsubscribe => unsubscribe());
    this.socketUnsubscribers = [];
    this.signaling.disconnect();
  }

  // ---- call state -----------------------------------------------------------

  private applyCall(call: CallerCall): void {
    const current = this.state.call;
    if (current && current.uuid !== call.uuid) return;

    if (this.state.phase === 'ended') {
      this.setState({ call });
      return;
    }

    if (isTerminal(call.status)) {
      this.teardown();
      this.setState({ call, phase: 'ended', ending: false, endedLocalAt: Date.now(), consentPrompt: null, queuePosition: null });
      if (call.status === 'ENDED') {
        // The server keeps the socket ~60 s so ticket_created can still arrive during agent wrap-up.
        this.wrapUpTimer = setTimeout(() => this.disconnectSignaling(), WRAP_UP_SOCKET_MS);
      } else {
        this.disconnectSignaling();
      }
      return;
    }

    if (call.status === 'ONGOING' && this.state.answeredLocalAt === null) {
      this.stopPolling();
      this.setState({ call, answeredLocalAt: Date.now(), mediaState: 'connecting', queuePosition: null });
      startCallAudio();
      this.audioStarted = true;
      setSpeaker(false);
      if (this.session) void this.media?.start(this.session.iceServers);
      return;
    }

    this.setState({ call, queuePosition: call.status === 'QUEUED' ? this.state.queuePosition : null });
  }

  /** Ask the server for the real status (used after 409s and handshake errors). */
  private async reconcile(): Promise<void> {
    const call = this.state.call;
    const token = this.callToken;
    if (!call || !token) return;
    try {
      const { status, position } = await getQueuePosition(call.uuid, token);
      if (status === 'QUEUED') this.setState({ queuePosition: position });
      if (status !== call.status) this.applyCall({ ...call, status });
    } catch {
      // Keep the current state; the socket or the next poll will correct it.
    }
  }

  private startPolling(): void {
    if (this.pollTimer) return;
    this.pollTimer = setInterval(() => {
      if (this.signaling.isConnected || !isWaiting(this.state.call?.status)) {
        this.stopPolling();
        return;
      }
      void this.reconcile();
    }, QUEUE_POLL_MS);
  }

  private stopPolling(): void {
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = null;
  }

  // ---- token renewal --------------------------------------------------------

  private scheduleRenewal(): void {
    if (this.renewTimer) clearTimeout(this.renewTimer);
    this.renewTimer = null;
    const session = this.session;
    if (!session) return;
    const expiresAt = Math.min(Date.parse(session.expiresAt), Date.parse(session.iceExpiresAt));
    if (!Number.isFinite(expiresAt)) return;
    const delay = Math.max(expiresAt - RENEW_BEFORE_MS - Date.now(), MIN_RENEW_DELAY_MS);
    this.renewTimer = setTimeout(() => void this.renewSession(), delay);
  }

  private async renewSession(): Promise<boolean> {
    const call = this.state.call;
    const token = this.callToken;
    if (!call || !token || this.state.phase !== 'active') return false;
    try {
      const { call: fresh, session } = await renewCallSession(call.uuid, token);
      if (this.state.call?.uuid !== call.uuid) return false;
      this.callToken = session.callToken;
      this.session = session;
      this.media?.setIceServers(session.iceServers);
      void saveActiveCall({ uuid: call.uuid, callToken: session.callToken, expiresAt: session.expiresAt }).catch(() => undefined);
      this.scheduleRenewal();
      this.applyCall(fresh);
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) await this.reconcile();
      return false;
    }
  }

  // ---- cleanup --------------------------------------------------------------

  /** Releases media, audio session, timers and the persisted call. Keeps the socket and token for the wrap-up window. */
  private teardown(): void {
    this.media?.close();
    if (this.audioStarted) {
      stopCallAudio();
      this.audioStarted = false;
    }
    if (this.renewTimer) clearTimeout(this.renewTimer);
    this.renewTimer = null;
    this.stopPolling();
    void clearActiveCall().catch(() => undefined);
  }

  private releaseEverything(): void {
    this.generation += 1;
    this.teardown();
    this.disconnectSignaling();
    this.media = null;
    this.callToken = null;
    this.session = null;
    this.authRetryUsed = false;
  }
}
