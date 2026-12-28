import type { CallerCall, CallReason, CandidateType } from './api/types';

export interface QueuePositionEvent { position: number | null }
export interface ConsentPromptEvent { textVersion: string; textBody: string; textHash: string; nonce: string }
export interface ConsentRecordedEvent { decision: ConsentDecision }
export interface ProducerReadyEvent { role: 'CALLER' | 'AGENT' }
export interface PeerConnectionEvent { role: 'CALLER' | 'AGENT'; signaling: 'CONNECTED' | 'DISCONNECTED'; media: 'UNKNOWN' | 'CONNECTED' | 'DISCONNECTED' }
export interface CardBlockedEvent { maskedNumber: string; blockRef: string; blockedAt: string }
export interface TicketCreatedEvent { ticketNumber: string; subject: string }
/** Who places the call. Fixed when the call flow opens: a session that ends mid-call does not turn it into a guest call. */
export type CallOrigin = 'customer' | 'guest';
export type TicketListener = (ticket: TicketCreatedEvent, origin: CallOrigin) => void;
export type ConsentDecision = 'GIVEN' | 'DECLINED';
export type AckResult<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string } };

export type CallPhase = 'idle' | 'starting' | 'active' | 'ended';
export type MediaState = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'failed';

export interface CallState {
  phase: CallPhase;
  reason: CallReason | null;          // Selected locally before the server call exists.
  call: CallerCall | null;            // last server projection (REST or call_state)
  queuePosition: number | null;
  mediaState: MediaState;
  candidateType: CandidateType | null;
  agentConnection: PeerConnectionEvent | null;
  muted: boolean;
  speakerOn: boolean;
  ending: boolean;                    // hang-up/cancel request in flight
  endedByMe: boolean;                 // this device's hang-up succeeded (CallerCall has no endedBy)
  answeredLocalAt: number | null;     // Date.now() when status first became ONGOING (timer base; avoids device clock skew)
  endedLocalAt: number | null;
  consentPrompt: ConsentPromptEvent | null;   // shown in the in-call fallback dialog
  preConsent: ConsentDecision | null;         // answer given before queueing (R03), sent when the server asks
  cardBlocked: CardBlockedEvent | null;
  ticket: TicketCreatedEvent | null;
  errorMessage: string | null;        // Indonesian, already user-safe
}
