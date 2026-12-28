import { jest } from '@jest/globals';

/** Replaces the network. Everything above it stays real: apiRequest, the checks on the reply, and the query cache. */
export function mockFetch() {
  const fetchMock = jest.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>();
  globalThis.fetch = fetchMock;
  return fetchMock;
}

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers });

/** A wondr Care reply. */
export const success = (data: unknown) => json({ success: true, data });

/** A wondr Care error. */
export const failure = (status: number, code = `HTTP_${status}`, headers?: Record<string, string>) =>
  json({ success: false, error: { code, message: 'Refused' } }, status, headers);
