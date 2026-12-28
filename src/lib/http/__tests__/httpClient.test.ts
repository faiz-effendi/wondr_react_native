import { beforeEach, describe, expect, test } from '@jest/globals';
import { failure, json, mockFetch, success } from '@/testing/fetch';
import { apiRequest } from '../httpClient';

let fetchMock = mockFetch();
const sentHeaders = () => new Headers(fetchMock.mock.calls[0]?.[1]?.headers);

beforeEach(() => {
  fetchMock = mockFetch();
});

describe('a request', () => {
  test('is a GET without a token or body by default', async () => {
    // Arrange
    fetchMock.mockResolvedValue(success(null));

    // Act
    await apiRequest('/path', { baseUrl: 'https://example.test' });

    // Assert
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://example.test/path');
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ method: 'GET', body: undefined });
    expect(sentHeaders().has('Authorization')).toBe(false);
    expect(sentHeaders().has('Content-Type')).toBe(false);
  });

  test('sends the token in the header and the body as JSON', async () => {
    // Arrange
    fetchMock.mockResolvedValue(success(null));

    // Act
    await apiRequest('/path', { method: 'POST', token: 'fake-token', body: { a: 1 } });

    // Assert
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ method: 'POST', body: '{"a":1}' });
    expect(sentHeaders().get('Authorization')).toBe('Bearer fake-token');
    expect(sentHeaders().get('Content-Type')).toBe('application/json');
  });
});

describe('a reply', () => {
  test('gives the data inside the envelope', async () => {
    // Arrange
    fetchMock.mockResolvedValue(success({ a: 1 }));

    // Act & Assert
    await expect(apiRequest('/path')).resolves.toEqual({ a: 1 });
  });

  test('gives the whole body for a server without an envelope', async () => {
    // Arrange
    fetchMock.mockResolvedValue(json({ a: 1 }));

    // Act & Assert
    await expect(apiRequest('/path', { responseFormat: 'json' })).resolves.toEqual({ a: 1 });
  });

  test('is refused when the envelope is missing', async () => {
    // Arrange
    fetchMock.mockResolvedValue(json({ a: 1 }));

    // Act & Assert
    await expect(apiRequest('/path')).rejects.toMatchObject({ status: 200, code: 'HTTP_200' });
  });
});

describe('an error', () => {
  test('keeps the status, code, message and details of the server', async () => {
    // Arrange
    const error = { code: 'CONFLICT', message: 'Busy', details: { activeCallUuid: 'call-1' } };
    fetchMock.mockResolvedValue(json({ success: false, error }, 409));

    // Act & Assert
    await expect(apiRequest('/path')).rejects.toMatchObject({ name: 'ApiError', status: 409, ...error });
  });

  test('uses the HTTP status when the reply is not JSON', async () => {
    // Arrange
    fetchMock.mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 }));

    // Act & Assert
    await expect(apiRequest('/path')).rejects.toMatchObject({ status: 502, code: 'HTTP_502' });
  });

  test.each([['30', 30], ['soon', undefined], ['-1', undefined]])('with Retry-After "%s" asks to wait %p seconds', async (header, retryAfterSec) => {
    // Arrange
    fetchMock.mockResolvedValue(failure(429, 'RATE_LIMITED', { 'Retry-After': header }));

    // Act
    const error: unknown = await apiRequest('/path').catch((err: unknown) => err);

    // Assert
    expect(error).toHaveProperty('retryAfterSec', retryAfterSec);
  });

  test('is NETWORK_ERROR without a connection', async () => {
    // Arrange
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));

    // Act & Assert
    await expect(apiRequest('/path')).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  });

  test('is TIMEOUT when the server does not answer in time', async () => {
    // Arrange
    fetchMock.mockImplementation((_input, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
    }));

    // Act & Assert
    await expect(apiRequest('/path', { timeoutMs: 10 })).rejects.toMatchObject({ status: 0, code: 'TIMEOUT' });
  });
});
