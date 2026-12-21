import { getApiErrorMessage } from '@/lib/http/apiErrors';

export function toUserMessage(err: unknown): string {
  return getApiErrorMessage(err, {
    status: {
      429: e => `Terlalu banyak percobaan. Coba lagi dalam ${Math.max(1, Math.ceil((e.retryAfterSec ?? 60) / 60))} menit.`,
      409: 'Masih ada panggilan aktif dari perangkat ini. Coba lagi beberapa saat lagi.',
      400: 'Data yang kamu isi belum sesuai.',
    },
    server: 'Layanan CS sedang gangguan. Coba lagi nanti.',
  });
}
