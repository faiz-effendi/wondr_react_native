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

export const callReasonOptions: CallReasonOption[] = [
  { value: 'GENERAL', label: 'Pertanyaan umum', description: 'Info produk, layanan, dan lainnya', icon: 'help-circle-outline', tint: colors.lighterTurquoise },
  { value: 'LOGIN_ISSUE', label: 'Kendala login', description: 'Lupa PIN, akun terkunci, atau gagal masuk', icon: 'account-key-outline', tint: colors.lilac },
  { value: 'BLOCK_CARD', label: 'Blokir kartu', description: 'Kartu debit hilang atau dicuri', icon: 'credit-card-lock-outline', tint: colors.peach },
  { value: 'FRAUD_REPORT', label: 'Laporan penipuan', description: 'Transaksi mencurigakan atau kena tipu', icon: 'shield-alert-outline', tint: colors.rose },
];

export function callReasonLabel(reason: CallReason): string {
  return callReasonOptions.find(option => option.value === reason)?.label ?? 'Customer Service';
}
