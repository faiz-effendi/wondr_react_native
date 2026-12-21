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
