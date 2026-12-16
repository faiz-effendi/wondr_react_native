import { API_BASE_URL } from "../config/env";
import type { ApiErrorBody } from "./types";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  retryAfterSec?: number;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: unknown,
    retryAfterSec?: number,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.retryAfterSec = retryAfterSec;
  }
}

interface RequestOptions {
  method?: "GET" | "POST";
  token?: string;
  body?: unknown;
  timeoutMs?: number;
  baseUrl?: string;
  responseFormat?: "envelope" | "json";
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readErrorBody(json: unknown): ApiErrorBody | null {
  if (!isObject(json) || !isObject(json.error)) return null;
  const { code, message, details } = json.error;
  return {
    code: typeof code === "string" ? code : "",
    message: typeof message === "string" ? message : "",
    details,
  };
}

function parseRetryAfter(header: string | null): number | undefined {
  if (!header) return undefined;
  const seconds = Number(header);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : undefined;
}

export async function apiRequest<T>(
  path: string,
  {
    method = "GET",
    token,
    body,
    timeoutMs = 15000,
    baseUrl = API_BASE_URL,
    responseFormat = "envelope",
  }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    const timedOut = controller.signal.aborted;
    throw new ApiError(
      0,
      timedOut ? "TIMEOUT" : "NETWORK_ERROR",
      timedOut ? "Request timed out" : "Network request failed",
    );
  } finally {
    clearTimeout(timer);
  }

  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }

  if (res.ok) {
    if (responseFormat === "json") return json as T;
    if (isObject(json) && json.success === true) return json.data as T;
  }

  const error = readErrorBody(json);
  throw new ApiError(
    res.status,
    error?.code || `HTTP_${res.status}`,
    error?.message || `Request failed with status ${res.status}`,
    error?.details,
    parseRetryAfter(res.headers.get("Retry-After")),
  );
}
