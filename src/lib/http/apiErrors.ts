import { ApiError } from './httpClient';

/** The one sentence for "no connection" (status 0: NETWORK_ERROR or TIMEOUT). Callers cannot override it. */
export const CONNECTION_ERROR_MESSAGE = 'Koneksi internet bermasalah. Periksa jaringanmu lalu coba lagi.';
const DEFAULT_ERROR_MESSAGE = 'Terjadi kesalahan. Coba lagi.';

export function isApiError(err: unknown, status?: number): err is ApiError {
  return err instanceof ApiError && (status === undefined || err.status === status);
}

export function isUnauthorized(err: unknown): err is ApiError {
  return isApiError(err, 401);
}

type Message = string | ((err: ApiError) => string);

export interface ApiErrorMessages {
  /** Checked first, by `ApiError.code` (for example INVALID_CREDENTIALS). */
  codes?: Partial<Record<string, Message>>;
  /** By HTTP status. Status 0 always gives CONNECTION_ERROR_MESSAGE. */
  status?: Partial<Record<number, Message>>;
  /** Any 5xx without its own `status` entry. */
  server?: string;
  /** Any other ApiError. */
  fallback?: string;
  /** Anything that is not an ApiError. Defaults to `fallback`. */
  unknown?: string;
}

export function getApiErrorMessage(err: unknown, messages: ApiErrorMessages = {}): string {
  if (!(err instanceof ApiError)) return messages.unknown ?? messages.fallback ?? DEFAULT_ERROR_MESSAGE;
  const apiError = err;
  const resolve = (message: Message) => (typeof message === 'string' ? message : message(apiError));

  const byCode = messages.codes?.[apiError.code];
  if (byCode !== undefined) return resolve(byCode);
  if (apiError.status === 0) return CONNECTION_ERROR_MESSAGE;
  const byStatus = messages.status?.[apiError.status];
  if (byStatus !== undefined) return resolve(byStatus);
  if (apiError.status >= 500 && messages.server !== undefined) return messages.server;
  return messages.fallback ?? DEFAULT_ERROR_MESSAGE;
}
