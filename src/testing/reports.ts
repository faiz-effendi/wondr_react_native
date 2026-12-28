import type { ReportDetail, ReportPage, ReportSummary } from '@/features/report/api';

/** Made-up reports for the tests, in the shape the server sends. */
export const ticketNumber = (n: number) => `TKT-00000000-${String(n).padStart(4, '0')}`;

export function report(n: number, subject = `Laporan ${n}`): ReportSummary {
  return {
    ticketNumber: ticketNumber(n), subject, category: 'GENERAL', status: 'CREATED', stage: 1, stageLabel: 'Dibuat',
    needsAction: false, slaDueAt: null, resolutionNotes: null,
    createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z',
  };
}

export const reportDetail = (n: number, subject?: string): ReportDetail => ({
  ...report(n, subject),
  events: [{ type: 'CREATED', status: 'CREATED', message: null, time: '2026-12-01T00:00:00.000Z', fromBank: true }],
});

export const reportPage = (page: number, items: ReportSummary[], total = items.length): ReportPage =>
  ({ items, page, pageSize: 20, total });
