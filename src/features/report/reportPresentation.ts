import { colors } from '@/shared/theme/colors';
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

/** Dot colours. Always shown together with the label. */
export const statusColors: Record<ReportStatus, string> = {
  CREATED: colors.muted,
  IN_PROGRESS: colors.turquoise,
  WAITING_CUSTOMER: colors.orange,
  COMPLETED: colors.success,
  CANCELLED: colors.danger,
};
