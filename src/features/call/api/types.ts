export type CallStatus = 'QUEUED' | 'RINGING' | 'ONGOING' | 'ENDED' | 'MISSED' | 'CANCELLED' | 'FAILED';
export type CallReason = 'GENERAL' | 'LOGIN_ISSUE' | 'BLOCK_CARD' | 'FRAUD_REPORT' | 'FAILED_TRANSACTION';
export type VerificationStatus = 'LOGGED_IN' | 'UNVERIFIED' | 'VERIFIED' | 'FAILED';
export type CandidateType = 'DIRECT' | 'RELAY';

/** Backend d6bcac2: only `deviceId` is required; the app sends no name or phone. */
export interface GuestSessionRequest { deviceId: string; guestName?: string | null; guestPhone?: string | null }
export interface GuestSessionResponse { token: string; tokenType: 'Bearer'; expiresAt: string; callUuid: string }

export interface StartCallRequest { callReason: CallReason } // `context` is Part B only

export interface IceServer { urls: string[]; username: string; credential: string }
export interface RealtimeSession {
  callToken: string; expiresAt: string; signalingPath: string;
  iceServers: IceServer[]; iceExpiresAt: string;
  reconnect: { graceSec: number; retryDelaysMs: number[] };
}
export interface CallerCall {
  uuid: string; status: CallStatus; callReason: CallReason; verificationStatus: VerificationStatus;
  queuedAt: string; answeredAt: string | null; endedAt: string | null;
}
export type StartCallResponse = CallerCall & { session: RealtimeSession };
export interface CallSessionResponse { call: CallerCall; session: RealtimeSession }
export interface QueuePosition { status: CallStatus; position: number | null }

/** One position of the caller. `accuracy` is in metres; `capturedAt` is ISO-8601. */
export interface CallerLocation { latitude: number; longitude: number; accuracy: number | null; capturedAt: string }

export const TERMINAL_STATUSES: readonly CallStatus[] = ['ENDED', 'MISSED', 'CANCELLED', 'FAILED'];
