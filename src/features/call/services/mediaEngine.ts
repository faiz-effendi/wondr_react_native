import { Device } from 'mediasoup-client';
import type { types as msTypes } from 'mediasoup-client';
import type { CandidateType, IceServer } from '../api/types';
import { SignalingError } from './signalingClient';
import type { SignalingClient } from './signalingClient';
import type { MediaState, ProducerReadyEvent } from '../types';

type IcePolicy = 'all' | 'relay';

interface TransportInfo {
  id: string;
  iceParameters: msTypes.IceParameters;
  iceCandidates: msTypes.IceCandidate[];
  dtlsParameters: msTypes.DtlsParameters;
}

interface ConsumerInfo {
  id: string;
  producerId: string;
  kind: 'audio';
  rtpParameters: msTypes.RtpParameters;
}

function readString(obj: unknown, key: string): string | undefined {
  if (typeof obj !== 'object' || obj === null) return undefined;
  const value: unknown = Reflect.get(obj, key);
  return typeof value === 'string' ? value : undefined;
}

function readBoolean(obj: unknown, key: string): boolean {
  if (typeof obj !== 'object' || obj === null) return false;
  return Reflect.get(obj, key) === true;
}

/** The socket is down (request buffered past its timeout) or the SFU was briefly slow: retry after the rejoin, do not fail the call. */
function isTransient(err: unknown): boolean {
  return err instanceof SignalingError && ['TIMEOUT', 'NOT_CONNECTED', 'SERVICE_UNAVAILABLE'].includes(err.code);
}

function readNumber(report: unknown, key: string): number | undefined {
  if (typeof report !== 'object' || report === null) return undefined;
  const value: unknown = Reflect.get(report, key);
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

/**
 * Caller-side mediasoup session: one send transport (mic producer) and one recv transport
 * (agent consumer). Order follows the backend's realtime-api.md §5.
 */
export class MediaEngine {
  private signaling: SignalingClient;
  private onState: (state: MediaState, candidate?: CandidateType) => void;

  private generation = 0;
  private device: Device | null = null;
  private sendTransport: msTypes.Transport | null = null;
  private recvTransport: msTypes.Transport | null = null;
  private producer: msTypes.Producer | null = null;
  private consumer: msTypes.Consumer | null = null;
  private localStream: MediaStream | null = null;
  private unsubscribers: (() => void)[] = [];
  private consuming = false;
  /** A consume was asked for while one was in flight; run it once that one settles (never drop producer_ready). */
  private consumeQueued = false;
  private replaceQueued = false;
  /** media_disconnected was sent (or media_connected could not be sent): the server's 45 s media timer runs until media_connected. */
  private mediaReportPending = false;
  private candidateType: CandidateType = 'DIRECT';
  private muted = false;
  private iceServers: IceServer[] = [];
  private policy: IcePolicy = 'all';
  private relayRetried = false;
  private notFoundRestarted = false;
  private audioStatsTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(signaling: SignalingClient, onState: (state: MediaState, candidate?: CandidateType) => void) {
    this.signaling = signaling;
    this.onState = onState;
  }

  get isRunning(): boolean {
    return this.sendTransport !== null;
  }

  async start(iceServers: IceServer[], policy: IcePolicy = 'all'): Promise<void> {
    this.close();
    const gen = this.generation;
    this.iceServers = iceServers;
    this.policy = policy;
    this.onState('connecting');

    try {
      const { rtpCapabilities } = await this.signaling.request<{ rtpCapabilities: msTypes.RtpCapabilities }>('get_rtp_capabilities', {});
      if (gen !== this.generation) return;
      const device = new Device({ handlerName: 'ReactNative106' });
      await device.load({ routerRtpCapabilities: rtpCapabilities });
      if (gen !== this.generation) return;
      this.device = device;

      const sendInfo = await this.signaling.request<TransportInfo>('create_transport', { direction: 'send' });
      if (gen !== this.generation) return;
      const sendTransport = device.createSendTransport({ ...sendInfo, iceServers, iceTransportPolicy: policy });
      this.sendTransport = sendTransport;
      this.wireTransport(sendTransport, gen);
      sendTransport.on('produce', ({ rtpParameters }, callback, errback) => {
        this.signaling.request<{ producerId: string }>('produce', { transportId: sendTransport.id, rtpParameters })
          .then(({ producerId }) => callback({ id: producerId }))
          .catch((err: unknown) => errback(err instanceof Error ? err : new Error('produce failed')));
      });
      sendTransport.on('connectionstatechange', state => {
        if (gen !== this.generation) return;
        void this.handleSendState(state, gen);
      });

      const recvInfo = await this.signaling.request<TransportInfo>('create_transport', { direction: 'recv' });
      if (gen !== this.generation) return;
      const recvTransport = device.createRecvTransport({ ...recvInfo, iceServers, iceTransportPolicy: policy });
      this.recvTransport = recvTransport;
      this.wireTransport(recvTransport, gen);
      recvTransport.on('connectionstatechange', state => {
        if (gen !== this.generation || state !== 'failed') return;
        void this.handleSendState('failed', gen);
      });

      // registerGlobals() installs react-native-webrtc behind navigator.mediaDevices.
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      if (gen !== this.generation) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      this.localStream = stream;
      const track = stream.getAudioTracks()[0];
      if (!track) throw new Error('No microphone track');

      const producer = await sendTransport.produce({ track });
      if (gen !== this.generation) return;
      this.producer = producer;
      if (this.muted) producer.pause();
      if (__DEV__) this.sampleOutgoingAudio(producer, sendTransport, 10);

      this.unsubscribers.push(this.signaling.on<ProducerReadyEvent>('producer_ready', ({ role }) => {
        // The agent produced (again, e.g. after its reconnect): the server-side consumer we had is gone.
        if (role === 'AGENT' && gen === this.generation) void this.consumeAgent(gen, true);
      }));
      await this.consumeAgent(gen, false);
    } catch (err) {
      if (gen !== this.generation) return;
      this.handleMediaError(err);
    }
  }

  /** Renewed TURN credentials; used by the next (relay) transport rebuild. */
  setIceServers(iceServers: IceServer[]): void {
    this.iceServers = iceServers;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (!this.producer) return;
    if (muted) this.producer.pause();
    else this.producer.resume();
  }

  /**
   * After the call socket rejoins. The SFU keeps transports and producers per role across socket reconnects, so healthy
   * transports are reused; it never replays producer_ready, so the agent's audio is consumed again once.
   */
  async resync(iceServers: IceServer[]): Promise<void> {
    this.iceServers = iceServers;
    const gen = this.generation;
    const send = this.sendTransport;
    const recv = this.recvTransport;
    const broken = (t: msTypes.Transport | null) => !t || t.closed || t.connectionState === 'failed';
    if (!this.producer || this.producer.closed || broken(send) || broken(recv) || !send || !recv) {
      await this.start(iceServers, this.policy);
      return;
    }
    if (send.connectionState === 'disconnected' || recv.connectionState === 'disconnected') {
      try {
        await this.restartIce();
      } catch (err) {
        if (gen === this.generation && !isTransient(err)) this.handleMediaError(err);
        return;
      }
    } else if (send.connectionState === 'connected') {
      this.onState('connected', this.candidateType);
      if (this.mediaReportPending) await this.reportConnected(gen);
    }
    if (gen === this.generation) await this.consumeAgent(gen, true);
  }

  /** The agent's side came back: it may have rebuilt its media, so consume its current producer. */
  refreshAgentAudio(): void {
    if (this.recvTransport) void this.consumeAgent(this.generation, true);
  }

  async restartIce(): Promise<void> {
    const gen = this.generation;
    for (const transport of [this.sendTransport, this.recvTransport]) {
      if (!transport || transport.closed) continue;
      const { iceParameters } = await this.signaling.request<{ iceParameters: msTypes.IceParameters }>('restart_ice', { transportId: transport.id });
      if (gen !== this.generation) return;
      await transport.restartIce({ iceParameters });
    }
  }

  /** Safe to call more than once. Never stops the remote track while the call is live: only on close. */
  close(): void {
    this.generation += 1;
    clearTimeout(this.audioStatsTimer);
    this.audioStatsTimer = undefined;
    this.unsubscribers.forEach(unsubscribe => unsubscribe());
    this.unsubscribers = [];
    this.producer?.close();
    this.consumer?.close();
    this.sendTransport?.close();
    this.recvTransport?.close();
    this.localStream?.getTracks().forEach(track => track.stop());
    this.producer = null;
    this.consumer = null;
    this.sendTransport = null;
    this.recvTransport = null;
    this.localStream = null;
    this.device = null;
    this.consuming = false;
    this.consumeQueued = false;
    this.replaceQueued = false;
  }

  private wireTransport(transport: msTypes.Transport, gen: number): void {
    transport.on('connect', ({ dtlsParameters }, callback, errback) => {
      if (gen !== this.generation) return;
      this.signaling.request('connect_transport', { transportId: transport.id, dtlsParameters })
        .then(() => callback())
        .catch((err: unknown) => errback(err instanceof Error ? err : new Error('connect_transport failed')));
    });
  }

  /**
   * Consumes the agent's audio, one request at a time. The server keeps one consumer per side and closes the previous one
   * on every consume, so a second concurrent request would leave us resuming a dead consumer; and a producer_ready that
   * lands while a request is in flight must not be dropped (that request may already have returned null).
   */
  private async consumeAgent(gen: number, replace: boolean): Promise<void> {
    if (this.consuming) {
      this.consumeQueued = true;
      this.replaceQueued = this.replaceQueued || replace;
      return;
    }
    this.consuming = true;
    try {
      let nextReplace = replace;
      for (;;) {
        this.consumeQueued = false;
        this.replaceQueued = false;
        await this.consumeOnce(gen, nextReplace);
        if (gen !== this.generation || !this.consumeQueued) break;
        nextReplace = this.replaceQueued;
      }
    } finally {
      if (gen === this.generation) this.consuming = false;
    }
  }

  private async consumeOnce(gen: number, replace: boolean): Promise<void> {
    const recvTransport = this.recvTransport;
    const device = this.device;
    if (!recvTransport || recvTransport.closed || !device) return;
    if (this.consumer && !this.consumer.closed && !replace) return;
    try {
      const { consumer: info } = await this.signaling.request<{ consumer: ConsumerInfo | null }>('consume', {
        transportId: recvTransport.id,
        rtpCapabilities: device.rtpCapabilities,
      });
      if (gen !== this.generation) return;
      // null: the agent has no producer (yet, or any more); its producer_ready brings us back here.
      if (!info) return;
      // The server closed our previous consumer when it made this one.
      this.consumer?.close();
      this.consumer = null;
      const consumer = await recvTransport.consume({ id: info.id, producerId: info.producerId, kind: 'audio', rtpParameters: info.rtpParameters });
      if (gen !== this.generation) {
        consumer.close();
        return;
      }
      this.consumer = consumer;
      // react-native-webrtc plays remote audio tracks automatically.
      await this.signaling.request('resume_consumer', { consumerId: consumer.id });
    } catch (err) {
      if (gen !== this.generation) return;
      // Socket down: resync() consumes again after the rejoin.
      if (isTransient(err)) return;
      this.handleMediaError(err);
    }
  }

  private async reportConnected(gen: number): Promise<void> {
    try {
      await this.signaling.request('media_connected', { candidateType: this.candidateType });
      if (gen === this.generation) this.mediaReportPending = false;
    } catch {
      // Sent again by resync() after the socket rejoins; until then the server's media timer keeps running.
      if (gen === this.generation) this.mediaReportPending = true;
    }
  }

  private async handleSendState(state: msTypes.ConnectionState, gen: number): Promise<void> {
    try {
      if (state === 'connected') {
        this.notFoundRestarted = false;
        this.candidateType = await this.detectCandidateType();
        if (gen !== this.generation) return;
        this.onState('connected', this.candidateType);
        await this.reportConnected(gen);
      } else if (state === 'disconnected') {
        this.onState('reconnecting');
        this.mediaReportPending = true;
        await this.signaling.request('media_disconnected', {}).catch(() => undefined);
        try {
          await this.restartIce();
        } catch (err) {
          // Socket down too: resync() restarts ICE after the rejoin.
          if (!isTransient(err)) throw err;
        }
      } else if (state === 'failed') {
        if (this.policy !== 'relay' && !this.relayRetried) {
          this.relayRetried = true;
          this.onState('reconnecting');
          this.mediaReportPending = true;
          await this.signaling.request('media_disconnected', {}).catch(() => undefined);
          await this.start(this.iceServers, 'relay');
        } else {
          this.onState('failed');
        }
      }
    } catch (err) {
      if (gen === this.generation) this.handleMediaError(err);
    }
  }

  /** NOT_FOUND while ONGOING means the SFU restarted: rebuild from get_rtp_capabilities once. */
  private handleMediaError(err: unknown): void {
    if (err instanceof SignalingError && err.code === 'NOT_FOUND' && !this.notFoundRestarted) {
      this.notFoundRestarted = true;
      void this.start(this.iceServers, this.policy);
      return;
    }
    this.onState('failed');
  }

  private sampleOutgoingAudio(producer: msTypes.Producer, transport: msTypes.Transport, samplesLeft: number): void {
    this.audioStatsTimer = setTimeout(async () => {
      if (this.producer !== producer || producer.closed) return;
      try {
        const stats = await producer.getStats();
        if (this.producer !== producer || producer.closed) return;
        const reports: unknown[] = [];
        stats.forEach((report: unknown) => reports.push(report));
        const source = reports.find(report => readString(report, 'type') === 'media-source');
        const outgoing = reports.find(report => readString(report, 'type') === 'outbound-rtp');
        const remote = reports.find(report => readString(report, 'type') === 'remote-inbound-rtp');
        console.info('[GuestCallAudio]', JSON.stringify({
          sendState: transport.connectionState,
          paused: producer.paused,
          micEnabled: producer.track?.enabled,
          micState: producer.track?.readyState,
          audioLevel: readNumber(source, 'audioLevel'),
          audioEnergy: readNumber(source, 'totalAudioEnergy'),
          samplesDuration: readNumber(source, 'totalSamplesDuration'),
          packetsSent: readNumber(outgoing, 'packetsSent'),
          bytesSent: readNumber(outgoing, 'bytesSent'),
          remotePacketsLost: readNumber(remote, 'packetsLost'),
          remoteRoundTripTime: readNumber(remote, 'roundTripTime'),
        }));
      } catch {
        if (this.producer === producer) console.info('[GuestCallAudio] Sender stats unavailable');
      }
      if (this.producer === producer && !producer.closed && samplesLeft > 1) {
        this.sampleOutgoingAudio(producer, transport, samplesLeft - 1);
      }
    }, 2000);
  }

  private async detectCandidateType(): Promise<CandidateType> {
    const transport = this.sendTransport;
    if (!transport) return 'DIRECT';
    const stats = await transport.getStats();
    const reports: unknown[] = [];
    stats.forEach((report: unknown) => reports.push(report));

    const pair = reports.find(report => readString(report, 'type') === 'candidate-pair'
      && readString(report, 'state') === 'succeeded'
      && (readBoolean(report, 'nominated') || readBoolean(report, 'selected')));
    const localId = readString(pair, 'localCandidateId');
    const local = reports.find(report => readString(report, 'type') === 'local-candidate' && readString(report, 'id') === localId);
    if (readString(local, 'candidateType') === 'relay' || readString(local, 'relayProtocol')) return 'RELAY';
    return 'DIRECT';
  }
}
