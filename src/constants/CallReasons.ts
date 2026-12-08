import type { CallReason } from '../services/api/types';

export const callReasonOptions: { value: CallReason; label: string }[] = [
  { value: 'GENERAL', label: 'Pertanyaan umum' },
  { value: 'LOGIN_ISSUE', label: 'Kendala login' },
  { value: 'BLOCK_CARD', label: 'Blokir kartu' },
  { value: 'FRAUD_REPORT', label: 'Laporan penipuan' },
];

export function callReasonLabel(reason: CallReason): string {
  return callReasonOptions.find(option => option.value === reason)?.label ?? 'Customer Service';
}
