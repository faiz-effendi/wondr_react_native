import { apiRequest } from '@/lib/http/httpClient';

export type ReportStatus = 'CREATED' | 'IN_PROGRESS' | 'WAITING_CUSTOMER' | 'COMPLETED' | 'CANCELLED';
export type ReportCategory = 'LOGIN_ISSUE' | 'CARD_REPLACEMENT' | 'FRAUD_INVESTIGATION' | 'TRANSACTION_DISPUTE' | 'GENERAL';

export interface ReportEvent {
  type: 'CREATED' | 'STATUS_CHANGED' | 'PUBLIC_UPDATE' | 'CUSTOMER_REPLY';
  status: ReportStatus | null;
  message: string | null;
  time: string;
  fromBank: boolean;
}

export interface ReportDetail {
  ticketNumber: string;
  subject: string;
  category: ReportCategory;
  status: ReportStatus;
  stage: 1 | 2 | 3;
  stageLabel: 'Dibuat' | 'Diproses' | 'Selesai' | 'Dibatalkan';
  needsAction: boolean;
  slaDueAt: string | null;
  resolutionNotes: string | null;
  createdAt: string;
  updatedAt: string;
  events: ReportEvent[];
}

export function lookupReport(ticketNumber: string, phone: string): Promise<ReportDetail> {
  return apiRequest<ReportDetail>('/api/guest/tickets/lookup', { method: 'POST', body: { ticketNumber, phone } });
}
