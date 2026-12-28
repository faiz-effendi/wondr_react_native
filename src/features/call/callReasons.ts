import type { MciGlyphName } from '@/shared/types';
import { colors } from '@/shared/theme/colors';
import type { CallReason } from './api/types';

export interface CallReasonOption {
  value: CallReason;
  label: string;
  description: string;
  icon: MciGlyphName;
  tint: string;
}

/** In the order of the screen. */
export const callReasonOptions: CallReasonOption[] = [
  { value: 'FAILED_TRANSACTION', label: 'Transaksi gagal', description: 'Saldo terpotong, transfer atau QRIS gagal', icon: 'bank-transfer', tint: colors.yellow },
  { value: 'GENERAL', label: 'Pertanyaan umum', description: 'Info produk, layanan, dan lainnya', icon: 'help-circle-outline', tint: colors.turquoise },
  { value: 'LOGIN_ISSUE', label: 'Kendala login', description: 'Lupa PIN, akun terkunci, atau gagal masuk', icon: 'account-key-outline', tint: colors.lilac },
  { value: 'BLOCK_CARD', label: 'Blokir kartu', description: 'Kartu debit hilang atau dicuri', icon: 'credit-card-lock-outline', tint: colors.orange },
  { value: 'FRAUD_REPORT', label: 'Laporan penipuan', description: 'Transaksi mencurigakan atau kena tipu', icon: 'shield-alert-outline', tint: colors.danger },
];

export function callReasonLabel(reason: CallReason): string {
  return callReasonOptions.find(option => option.value === reason)?.label ?? 'Customer Service';
}