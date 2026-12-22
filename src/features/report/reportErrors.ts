import { getApiErrorMessage, isApiError } from '@/lib/http/apiErrors';

/** `detail`: the error is about one report (404 means it does not exist), not the list. */
export function getErrorMessage(error: unknown, detail: boolean): string {
  return getApiErrorMessage(error, {
    status: {
      ...(detail ? { 404: 'Laporan tidak ditemukan.' } : {}),
      403: 'Akses laporan tidak tersedia.',
      429: 'Terlalu banyak permintaan. Coba lagi sebentar.',
    },
    fallback: 'Laporan belum bisa dimuat. Coba lagi sebentar.',
  });
}

export function canRetry(error: unknown, detail: boolean): boolean {
  return !(isApiError(error, 403) || (detail && isApiError(error, 404)));
}
