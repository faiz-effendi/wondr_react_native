import { describe, expect, test } from '@jest/globals';
import { CONNECTION_ERROR_MESSAGE, getApiErrorMessage, isApiError, isUnauthorized } from '../apiErrors';
import { ApiError } from '../httpClient';

const error = (status: number, code = `HTTP_${status}`, retryAfterSec?: number) =>
  new ApiError(status, code, 'message', undefined, retryAfterSec);

describe('getApiErrorMessage', () => {
  test('always uses the connection message for status 0', () => {
    // Act & Assert
    expect(getApiErrorMessage(error(0, 'NETWORK_ERROR'))).toBe(CONNECTION_ERROR_MESSAGE);
    expect(getApiErrorMessage(error(0, 'TIMEOUT'), { status: { 0: 'x' }, fallback: 'y' })).toBe(CONNECTION_ERROR_MESSAGE);
  });

  test('checks codes before status', () => {
    // Arrange
    const messages = { codes: { INVALID_CREDENTIALS: 'code' }, status: { 401: 'status' } };

    // Act & Assert
    expect(getApiErrorMessage(error(401, 'INVALID_CREDENTIALS'), messages)).toBe('code');
    expect(getApiErrorMessage(error(401), messages)).toBe('status');
  });

  test('passes the error to a message function', () => {
    // Act & Assert
    expect(getApiErrorMessage(error(429, 'RATE_LIMITED', 120), { status: { 429: e => `${e.retryAfterSec ?? 0} s` } })).toBe('120 s');
  });

  test('uses server for 5xx unless the status has its own entry', () => {
    // Act & Assert
    expect(getApiErrorMessage(error(503), { server: 'server' })).toBe('server');
    expect(getApiErrorMessage(error(503), { server: 'server', status: { 503: 'own' } })).toBe('own');
  });

  test('falls back', () => {
    // Act & Assert
    expect(getApiErrorMessage(error(418), { fallback: 'fallback' })).toBe('fallback');
    expect(getApiErrorMessage(new Error('x'), { unknown: 'unknown', fallback: 'fallback' })).toBe('unknown');
    expect(getApiErrorMessage(new Error('x'), { fallback: 'fallback' })).toBe('fallback');
    expect(getApiErrorMessage(new Error('x'))).toBe('Terjadi kesalahan. Coba lagi.');
  });
});

describe('isApiError', () => {
  test('matches the status when given', () => {
    // Act & Assert
    expect(isApiError(error(404), 404)).toBe(true);
    expect(isApiError(error(400), 404)).toBe(false);
    expect(isApiError(new Error('x'), 404)).toBe(false);
    expect(isUnauthorized(error(401))).toBe(true);
  });
});
