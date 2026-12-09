import { apiRequest } from '@/lib/http/httpClient';
import type { GuestSessionRequest, GuestSessionResponse } from './types';

export function startGuestSession(req: GuestSessionRequest): Promise<GuestSessionResponse> {
  return apiRequest<GuestSessionResponse>('/api/guest/session', { method: 'POST', body: req });
}
