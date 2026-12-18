import type { ReportCategory, ReportStatus } from './api';

export const categoryLabels = {
  LOGIN_ISSUE: 'Kendala login',
  CARD_REPLACEMENT: 'Penggantian kartu',
  FRAUD_INVESTIGATION: 'Investigasi penipuan',
  TRANSACTION_DISPUTE: 'Kendala transaksi',
  GENERAL: 'Umum',
} satisfies Record<ReportCategory, string>;

export const statusLabels: Record<ReportStatus, string> = {
  CREATED: 'Dibuat',
  IN_PROGRESS: 'Diproses',
  WAITING_CUSTOMER: 'Menunggu tanggapan',
  COMPLETED: 'Selesai',
  CANCELLED: 'Dibatalkan',
};

const dateFormat = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export function formatDate(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '—';
  return `${dateFormat.format(date)}, ${timeFormat.format(date).replace(':', '.')} WIB`;
}
