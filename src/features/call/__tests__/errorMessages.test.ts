import { describe, expect, it } from '@jest/globals';
import { ApiError } from '@/lib/http/httpClient';
import { toUserMessage } from '../api/errorMessages';

describe('toUserMessage', () => {
  it('rounds the 429 wait up to whole minutes', () => {
    expect(toUserMessage(new ApiError(429, 'RATE_LIMITED', 'x', undefined, 120))).toBe('Terlalu banyak percobaan. Coba lagi dalam 2 menit.');
    expect(toUserMessage(new ApiError(429, 'RATE_LIMITED', 'x'))).toBe('Terlalu banyak percobaan. Coba lagi dalam 1 menit.');
  });
  it('keeps the call messages', () => {
    expect(toUserMessage(new ApiError(0, 'NETWORK_ERROR', 'x'))).toBe('Koneksi internet bermasalah. Periksa jaringanmu lalu coba lagi.');
    expect(toUserMessage(new ApiError(409, 'CONFLICT', 'x'))).toBe('Masih ada panggilan aktif dari perangkat ini. Coba lagi beberapa saat lagi.');
    expect(toUserMessage(new ApiError(502, 'HTTP_502', 'x'))).toBe('Layanan CS sedang gangguan. Coba lagi nanti.');
    expect(toUserMessage(new Error('x'))).toBe('Terjadi kesalahan. Coba lagi.');
  });
});
