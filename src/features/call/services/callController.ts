import { Platform } from 'react-native';
import { cancelCall, getQueuePosition, hangUpCall, renewCallSession, shareLocation, startCall } from '../api/callApi';
import { toUserMessage } from '../api/errorMessages';
import { startGuestSession } from '../api/guestApi';
import { isApiError } from '@/lib/http/apiErrors';
import type { ApiError } from '@/lib/http/httpClient';
import { TERMINAL_STATUSES } from '../api/types';
import type { CallerCall, CallReason, CallSessionResponse, CallStatus, RealtimeSession } from '../api/types';
import { getDeviceId } from '@/lib/device/deviceId';
import { clearActiveCall, loadActiveCall, saveActiveCall } from './activeCallStore';
import { setSpeaker, startCallAudio, stopCallAudio } from './audioRoute';
import { findCallerLocation } from './callerLocation';
import { MediaEngine } from './mediaEngine';
import { requestMicPermission } from './micPermission';
import { SignalingClient } from './signalingClient';
import type {
  CallOrigin,
  CallState,
  CardBlockedEvent,
  ConsentDecision,
  ConsentPromptEvent,
  PeerConnectionEvent,
  QueuePositionEvent,
  TicketCreatedEvent,
  TicketListener,
} from '../types';

const QUEUE_POLL_MS = 10000;
const WRAP_UP_SOCKET_MS = 60000;
const RENEW_BEFORE_MS = 120000;
const MIN_RENEW_DELAY_MS = 5000;
type GetCustomerToken = (rejectedToken?: string) => Promise<string>;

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
  preConsent: null,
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
  private ticketListeners = new Set<TicketListener>();

  private generation = 0;
  private starting = false;
  private cancelRequested = false;
  private callToken: string | null = null;
  private customerToken: GetCustomerToken | null = null;
  private session: RealtimeSession | null = null;
  private renewing: Promise<boolean> | null = null;
  private signaling = new SignalingClient();
  private media: MediaEngine | null = null;
  private socketUnsubscribers: (() => void)[] = [];
  private audioStarted = false;
  private authRetryUsed = false;
  /** The call socket dropped while the call was active; the next connect is a rejoin. */
  private signalingLost = false;
  /** A `consent` request is pending; a re-sent prompt must not send the answer twice. */
  private consentInFlight = false;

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

  /** Every report the agent creates. Also called for one that arrives after reset(), when the state is idle again. */
  onTicket = (listener: TicketListener): (() => void) => {
    this.ticketListeners.add(listener);
    return () => {
      this.ticketListeners.delete(listener);
    };
  };

  // ---- public actions ------------------------------------------------------

  startGuestCall = (reason: CallReason, consent: ConsentDecision): Promise<void> => this.start(reason, consent);

  startCustomerCall = (reason: CallReason, getToken: GetCustomerToken, consent: ConsentDecision): Promise<void> =>
    this.start(reason, consent, getToken);

  private async start(callReason: CallReason, consent: ConsentDecision, getCustomerToken?: GetCustomerToken): Promise<void> {
    if (this.starting || this.state.phase === 'starting' || this.state.phase === 'active') return;
    this.starting = true;
    this.releaseEverything(false);
    const gen = this.generation;
    this.cancelRequested = false;
    this.state = { ...initialState, phase: 'starting', reason: callReason, preConsent: consent };
    this.setState({});

    try {
      // The screen before this asked already. This is for a permission that ended since then, for example "only this time".
      const mic = await requestMicPermission();
      if (gen !== this.generation || this.cancelRequested) return;
      if (mic !== 'granted') {
        this.setState({
          phase: 'ended',
          errorMessage: mic === 'blocked'
            ? 'Izinkan mikrofon di Pengaturan HP, lalu coba lagi.'
            : 'Izin mikrofon dibutuhkan untuk menelepon CS.',
        });
        return;
      }

      const token = getCustomerToken ? await getCustomerToken() : (await startGuestSession({ deviceId: await getDeviceId() })).token;
      if (gen !== this.generation || this.cancelRequested) return;
      let result: CallSessionResponse;
      let created = false;
      try {
        const response = await startCall(token, { callReason }).catch(async (err: unknown) => {
          if (!getCustomerToken || !isApiError(err, 401)
            || gen !== this.generation || this.cancelRequested) throw err;
          const refreshedToken = await getCustomerToken(token);
          if (gen !== this.generation || this.cancelRequested) throw err;
          return startCall(refreshedToken, { callReason });
        });
        created = true;
        const { session, ...call } = response;
        result = { call, session };
      } catch (err) {
        if (gen !== this.generation || this.cancelRequested) return;
        const rejoined = await this.tryRejoin(err, gen, getCustomerToken);
        if (!rejoined) throw err;
        result = rejoined;
      }

      if (gen !== this.generation) {
        if (created && isWaiting(result.call.status)) {
          void cancelCall(result.call.uuid, result.session.callToken).catch(() => undefined);
        }
        return;
      }
      this.customerToken = getCustomerToken ?? null;
      this.adoptSession(result.call, result.session);
    } catch (err) {
      if (gen === this.generation && !this.cancelRequested) {
        const errorMessage = getCustomerToken && isApiError(err, 401)
          ? 'Sesi login tidak dapat digunakan. Masuk kembali untuk menelepon CS.'
          : toUserMessage(err);
        this.setState({ phase: 'ended', errorMessage });
      }
    } finally {
      this.starting = false;
      if (gen === this.generation && this.state.phase === 'starting' && this.cancelRequested) {
        this.cancelRequested = false;
        this.setState(initialState);
      }
    }
  }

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
      if (isApiError(err, 409)) await this.reconcile();
      else this.setState({ errorMessage: toUserMessage(err) });
    } finally {
      if (this.state.phase !== 'ended') this.setState({ ending: false });
    }
  };

  hangUp = async (): Promise<void> => {
    const { call, ending } = this.state;
    const token = this.callToken;
    if (!call || !token || ending || call.status !== 'ONGOING') return;
    const gen = this.generation;

    // Set before the request: the socket's call_state ENDED can arrive before the REST response.
    this.setState({ ending: true, endedByMe: true });
    try {
      this.applyCall(await hangUpCall(call.uuid, token));
    } catch (err) {
      if (isApiError(err, 409)) {
        this.setState({ endedByMe: false, ending: false });
        await this.reconcile();
        return;
      }
      // The socket already reported the end, or the user left: keep the socket that waits for the report.
      if (gen !== this.generation || this.state.phase !== 'active') return;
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

  /** Answer from the in-call fallback dialog. Consent never blocks the call, so a failed send is not shown. */
  answerConsent = async (decision: ConsentDecision): Promise<void> => {
    const { consentPrompt } = this.state;
    if (!consentPrompt) return;
    this.setState({ consentPrompt: null });
    await this.submitConsent(consentPrompt, decision);
  };

  /**
   * After a call the agent can still create the report. The socket that brings it stays open after a guest call. After a
   * customer call it only does with `keepCustomerTickets`: a session that ends must not leave the socket to the next customer.
   */
  reset = ({ keepCustomerTickets = false } = {}): void => {
    if (this.wrapUpTimer && (keepCustomerTickets || !this.customerToken)) this.keepOnlyTicketListener();
    else this.releaseEverything();
    this.cancelRequested = false;
    this.state = initialState;
    this.setState({});
  };

  // ---- session & signaling --------------------------------------------------

  private async tryRejoin(err: unknown, gen: number, getCustomerToken?: GetCustomerToken): Promise<CallSessionResponse | null> {
    if (!isApiError(err, 409)) return null;
    const activeUuid = readActiveCallUuid(err);
    if (!activeUuid) return null;
    if (getCustomerToken) {
      const token = await getCustomerToken();
      if (gen !== this.generation || this.cancelRequested) return null;
      return renewCallSession(activeUuid, token);
    }
    const stored = await loadActiveCall();
    if (!stored || stored.uuid !== activeUuid || gen !== this.generation || this.cancelRequested) return null;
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
    void this.shareCallerLocation(call.uuid);

    if (this.cancelRequested) {
      this.cancelRequested = false;
      this.setState({ ending: false });
      void this.cancel();
    }
  }

  /** Sends one position in the background. The call never waits for it, and a failure is not shown. */
  private async shareCallerLocation(uuid: string): Promise<void> {
    const gen = this.generation;
    try {
      const location = await findCallerLocation();
      // Finding it can take a while: the caller may have left by now.
      if (gen !== this.generation || this.state.phase !== 'active' || this.state.ending || !this.callToken) return;
      await shareLocation(uuid, this.callToken, location);
    } catch {
      // Sharing is optional: no permission, location off, or the request failed.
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
      s.on<ConsentPromptEvent>('consent_prompt', prompt => this.handleConsentPrompt(prompt)),
      s.on('consent_recorded', () => this.setState({ consentPrompt: null })),
      s.on<PeerConnectionEvent>('peer_connection', event => this.handlePeerConnection(event)),
      s.on<CardBlockedEvent>('card_blocked', event => this.setState({ cardBlocked: event })),
      s.on<TicketCreatedEvent>('ticket_created', this.handleTicketCreated),
      s.on('server_shutdown', () => {
        if (this.state.call?.status === 'ONGOING') this.setState({ mediaState: 'reconnecting' });
      }),
      s.onConnectionChange((connected, reason) => this.handleConnectionChange(connected, reason)),
      s.onConnectError((code, retryAfterSec) => void this.handleConnectError(code, retryAfterSec)),
    ];
  }

  private handleTicketCreated = (ticket: TicketCreatedEvent): void => {
    if (this.state.phase !== 'idle') this.setState({ ticket });
    const origin: CallOrigin = this.customerToken ? 'customer' : 'guest';
    this.ticketListeners.forEach(listener => listener(ticket, origin));
  };

  /**
   * The server asks once the call is ONGOING, and again after a rejoin while unanswered. The pre-queue answer (R03) is
   * sent without a dialog, whatever text version the server sends (product decision: the R03 copy stays as designed).
   * The server therefore records the answer against its own text version, not the R03 copy. The in-call dialog only
   * asks when there is no pre-queue answer (a call resumed after an app restart) or sending fails.
   */
  private handleConsentPrompt(prompt: ConsentPromptEvent): void {
    const { preConsent } = this.state;
    if (!preConsent) {
      this.setState({ consentPrompt: prompt });
      return;
    }
    if (this.consentInFlight) return;
    const gen = this.generation;
    void this.submitConsent(prompt, preConsent).then(sent => {
      if (!sent && gen === this.generation && this.state.phase === 'active') this.setState({ consentPrompt: prompt });
    });
  }

  /** The only place that sends `consent`. Resolves false if it was not recorded. */
  private async submitConsent(prompt: ConsentPromptEvent, decision: ConsentDecision): Promise<boolean> {
    const { call } = this.state;
    if (!call) return false;
    this.consentInFlight = true;
    try {
      await this.signaling.request('consent', {
        callUuid: call.uuid,
        decision,
        textVersion: prompt.textVersion,
        nonce: prompt.nonce,
        deviceInfo: `${Platform.OS} ${String(Platform.Version)}`,
      });
      return true;
    } catch {
      return false;
    } finally {
      this.consentInFlight = false;
    }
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
    // A late answer for a call the user already left.
    if (this.state.phase === 'idle' || this.state.phase === 'starting') return;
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
        this.wrapUpTimer = setTimeout(() => {
          this.disconnectSignaling();
          this.callToken = null;
        }, WRAP_UP_SOCKET_MS);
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
    const gen = this.generation;
    try {
      const { status, position } = await getQueuePosition(call.uuid, token);
      if (gen !== this.generation || this.state.phase !== 'active') return;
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
    if (this.renewing) return this.renewing;
    const renewal = this.renewActiveSession(call.uuid, token, this.generation);
    this.renewing = renewal;
    try {
      return await renewal;
    } finally {
      if (this.renewing === renewal) this.renewing = null;
    }
  }

  private async renewActiveSession(uuid: string, token: string, gen: number): Promise<boolean> {
    const isCurrent = () => gen === this.generation && this.state.phase === 'active';
    const getCustomerToken = this.customerToken;
    try {
      const { call: fresh, session } = await renewCallSession(uuid, token).catch(async (err: unknown) => {
        if (!getCustomerToken || !isCurrent() || !isApiError(err, 401)) throw err;
        const customerToken = await getCustomerToken();
        if (!isCurrent()) throw err;
        return renewCallSession(uuid, customerToken);
      });
      if (!isCurrent()) return false;
      this.callToken = session.callToken;
      this.session = session;
      this.media?.setIceServers(session.iceServers);
      void saveActiveCall({ uuid, callToken: session.callToken, expiresAt: session.expiresAt }).catch(() => undefined);
      this.scheduleRenewal();
      this.applyCall(fresh);
      return true;
    } catch (err) {
      if (isCurrent() && isApiError(err, 409)) await this.reconcile();
      return false;
    }
  }

  // ---- cleanup --------------------------------------------------------------

  /** Releases media, audio session, timers and the persisted call. Keeps the socket and token for the wrap-up window. */
  private teardown(clearStoredCall = true): void {
    this.media?.close();
    if (this.audioStarted) {
      stopCallAudio();
      this.audioStarted = false;
    }
    if (this.renewTimer) clearTimeout(this.renewTimer);
    this.renewTimer = null;
    this.stopPolling();
    if (clearStoredCall) void clearActiveCall().catch(() => undefined);
  }

  /**
   * For a caller who leaves during the wrap-up window: everything of the call is released except the socket, its token
   * (for a reconnect) and wrapUpTimer, which closes them. The next call closes them earlier.
   */
  private keepOnlyTicketListener(): void {
    this.generation += 1;
    this.teardown();
    this.media = null;
    this.session = null;
    this.socketUnsubscribers.forEach(unsubscribe => unsubscribe());
    this.socketUnsubscribers = [this.signaling.on<TicketCreatedEvent>('ticket_created', this.handleTicketCreated)];
  }

  private releaseEverything(clearStoredCall = true): void {
    this.generation += 1;
    this.teardown(clearStoredCall);
    this.disconnectSignaling();
    this.media = null;
    this.callToken = null;
    this.customerToken = null;
    this.session = null;
    this.renewing = null;
    this.authRetryUsed = false;
  }
}
