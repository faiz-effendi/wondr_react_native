import { apiRequest } from '@/lib/http/httpClient';
import type { CallerCall, CallerLocation, CallSessionResponse, QueuePosition, StartCallRequest, StartCallResponse } from './types';

const callPath = (uuid: string, action: string) => `/api/calls/${encodeURIComponent(uuid)}/${action}`;

/** `token` must be a guest token (or, in Part B, a Wondr customer JWT). A call token is rejected with 403. */
export function startCall(token: string, req: StartCallRequest): Promise<StartCallResponse> {
  return apiRequest<StartCallResponse>('/api/calls', { method: 'POST', token, body: req });
}

export function getQueuePosition(uuid: string, callToken: string): Promise<QueuePosition> {
  return apiRequest<QueuePosition>(callPath(uuid, 'queue-position'), { token: callToken });
}

export function cancelCall(uuid: string, callToken: string): Promise<CallerCall> {
  return apiRequest<CallerCall>(callPath(uuid, 'cancel'), { method: 'POST', token: callToken });
}

export function hangUpCall(uuid: string, callToken: string): Promise<CallerCall> {
  return apiRequest<CallerCall>(callPath(uuid, 'hang-up'), { method: 'POST', token: callToken });
}

/** Replaces the position sent before. Only the agent who answers sees it, and it stays on the call after the end. */
export function shareLocation(uuid: string, callToken: string, location: CallerLocation): Promise<{ sharedAt: string }> {
  return apiRequest<{ sharedAt: string }>(callPath(uuid, 'location'), { method: 'POST', token: callToken, body: location });
}

export function renewCallSession(uuid: string, token: string): Promise<CallSessionResponse> {
  return apiRequest<CallSessionResponse>(callPath(uuid, 'session'), { method: 'POST', token });
}
