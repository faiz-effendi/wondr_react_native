import { describe, expect, test } from '@jest/globals';
import { CONNECTION_ERROR_MESSAGE } from '@/lib/http/apiErrors';
import { ApiError } from '@/lib/http/httpClient';
import { canRetry, getErrorMessage } from '../reportErrors';

const error = (status: number) => new ApiError(status, `HTTP_${status}`, 'Refused');
const GENERAL = 'Laporan belum bisa dimuat. Coba lagi sebentar.';

describe('the message for an error', () => {
  test.each([
    [0, false, CONNECTION_ERROR_MESSAGE],
    [403, false, 'Akses laporan tidak tersedia.'],
    [404, false, GENERAL],
    [404, true, 'Laporan tidak ditemukan.'],
    [429, false, 'Terlalu banyak permintaan. Coba lagi sebentar.'],
    [500, true, GENERAL],
  ])('status %i with detail %p', (status, detail, message) => {
    // Act & Assert
    expect(getErrorMessage(error(status), detail)).toBe(message);
  });
});

describe('trying again', () => {
  test.each([
    [0, false, true],
    [500, false, true],
    [403, false, false],
    [404, false, true],
    [404, true, false],
  ])('status %i with detail %p gives %p', (status, detail, possible) => {
    // Act & Assert
    expect(canRetry(error(status), detail)).toBe(possible);
  });
});
