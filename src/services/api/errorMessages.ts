import { ApiError } from '@/lib/http/httpClient';

export function toUserMessage(err: unknown): string {
  if (!(err instanceof ApiError)) return 'Terjadi kesalahan. Coba lagi.';

  if (err.code === 'NETWORK_ERROR' || err.code === 'TIMEOUT') {
    return 'Koneksi internet bermasalah. Periksa jaringanmu lalu coba lagi.';
  }
  if (err.status === 429) {
    const minutes = Math.max(1, Math.ceil((err.retryAfterSec ?? 60) / 60));
    return `Terlalu banyak percobaan. Coba lagi dalam ${minutes} menit.`;
  }
  if (err.status === 409) return 'Masih ada panggilan aktif dari perangkat ini. Coba lagi beberapa saat lagi.';
  if (err.status === 400) return 'Data yang kamu isi belum sesuai.';
  if (err.status >= 500) return 'Layanan CS sedang gangguan. Coba lagi nanti.';
  return 'Terjadi kesalahan. Coba lagi.';
}
