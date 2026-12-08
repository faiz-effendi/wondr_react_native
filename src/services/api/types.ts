export type CallStatus = 'QUEUED' | 'RINGING' | 'ONGOING' | 'ENDED' | 'MISSED' | 'CANCELLED' | 'FAILED';
export type CallReason = 'GENERAL' | 'LOGIN_ISSUE' | 'BLOCK_CARD' | 'FRAUD_REPORT';
export type VerificationStatus = 'LOGGED_IN' | 'UNVERIFIED' | 'VERIFIED' | 'FAILED';
export type CandidateType = 'DIRECT' | 'RELAY';

export interface ApiSuccess<T> { success: true; data: T; server_time: string }
export interface ApiErrorBody { code: string; message: string; details?: unknown }
export interface ApiFailure { success: false; error: ApiErrorBody; server_time: string; server_message?: string }

export interface GuestSessionRequest { deviceId: string; guestName: string; guestPhone?: string | null }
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

export const TERMINAL_STATUSES: readonly CallStatus[] = ['ENDED', 'MISSED', 'CANCELLED', 'FAILED'];
