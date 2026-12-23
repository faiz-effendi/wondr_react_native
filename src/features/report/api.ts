import { isUnauthorized } from '@/lib/http/apiErrors';
import { ApiError, apiRequest } from '@/lib/http/httpClient';

const reportStatuses = ['CREATED', 'IN_PROGRESS', 'WAITING_CUSTOMER', 'COMPLETED', 'CANCELLED'] as const;
const reportCategories = ['LOGIN_ISSUE', 'CARD_REPLACEMENT', 'FRAUD_INVESTIGATION', 'TRANSACTION_DISPUTE', 'GENERAL'] as const;
const reportEventTypes = ['CREATED', 'STATUS_CHANGED', 'PUBLIC_UPDATE', 'CUSTOMER_REPLY'] as const;
const stageLabels = ['Dibuat', 'Diproses', 'Selesai', 'Dibatalkan'] as const;

export type ReportStatus = typeof reportStatuses[number];
export type ReportCategory = typeof reportCategories[number];
export type GetReportAccessToken = (rejectedToken?: string) => Promise<string>;

export interface ReportEvent {
  type: typeof reportEventTypes[number];
  status: ReportStatus | null;
  message: string | null;
  time: string;
  fromBank: boolean;
}

export interface ReportSummary {
  ticketNumber: string;
  subject: string;
  category: ReportCategory;
  status: ReportStatus;
  stage: 1 | 2 | 3;
  stageLabel: typeof stageLabels[number];
  needsAction: boolean;
  slaDueAt: string | null;
  resolutionNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReportDetail extends ReportSummary {
  events: ReportEvent[];
}

export interface ReportPage {
  items: ReportSummary[];
  page: number;
  pageSize: number;
  total: number;
}

export function lookupReport(ticketNumber: string, phone: string): Promise<ReportDetail> {
  return apiRequest<ReportDetail>('/api/guest/tickets/lookup', { method: 'POST', body: { ticketNumber, phone } });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}

function isOneOf<T extends string>(value: unknown, choices: readonly T[]): value is T {
  return choices.some(choice => value === choice);
}

export const isReportStatus = (value: unknown): value is ReportStatus => isOneOf(value, reportStatuses);

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isReportSummary(value: unknown): value is ReportSummary {
  return isRecord(value) && typeof value.ticketNumber === 'string' && value.ticketNumber.trim().length > 0
    && typeof value.subject === 'string' && isOneOf(value.category, reportCategories) && isOneOf(value.status, reportStatuses)
    && (value.stage === 1 || value.stage === 2 || value.stage === 3) && isOneOf(value.stageLabel, stageLabels)
    && typeof value.needsAction === 'boolean' && isNullableString(value.slaDueAt) && isNullableString(value.resolutionNotes)
    && typeof value.createdAt === 'string' && typeof value.updatedAt === 'string';
}

function isReportEvent(value: unknown): value is ReportEvent {
  return isRecord(value) && isOneOf(value.type, reportEventTypes)
    && (value.status === null || isOneOf(value.status, reportStatuses)) && isNullableString(value.message)
    && typeof value.time === 'string' && typeof value.fromBank === 'boolean';
}

function isReportPage(value: unknown, page: number, pageSize: number): value is ReportPage {
  return isRecord(value) && value.page === page && value.pageSize === pageSize
    && typeof value.total === 'number' && Number.isSafeInteger(value.total) && value.total >= 0
    && Array.isArray(value.items) && value.items.every(isReportSummary);
}

function isReportDetail(value: unknown): value is ReportDetail {
  return isRecord(value) && Array.isArray(value.events) && value.events.every(isReportEvent) && isReportSummary(value);
}

function invalidResponse(): ApiError {
  return new ApiError(200, 'INVALID_RESPONSE', 'Invalid customer report response');
}

async function customerReportRequest(path: string, getAccessToken: GetReportAccessToken, signal: AbortSignal): Promise<unknown> {
  const request = (token: string) => {
    if (signal.aborted) throw new Error('Report request discarded');
    return apiRequest<unknown>(path, { token });
  };
  if (signal.aborted) throw new Error('Report request discarded');
  const token = await getAccessToken();
  try {
    return await request(token);
  } catch (error) {
    if (signal.aborted || !isUnauthorized(error)) throw error;
    return request(await getAccessToken(token));
  }
}

export async function listCustomerReports(page: number, pageSize: number, getAccessToken: GetReportAccessToken, signal: AbortSignal): Promise<ReportPage> {
  const data = await customerReportRequest(`/api/me/tickets?page=${page}&pageSize=${pageSize}`, getAccessToken, signal);
  if (!isReportPage(data, page, pageSize)) throw invalidResponse();
  return data;
}

export async function getCustomerReport(ticketNumber: string, getAccessToken: GetReportAccessToken, signal: AbortSignal): Promise<ReportDetail> {
  const data = await customerReportRequest(`/api/me/tickets/${encodeURIComponent(ticketNumber)}`, getAccessToken, signal);
  if (!isReportDetail(data) || data.ticketNumber !== ticketNumber) throw invalidResponse();
  return data;
}
