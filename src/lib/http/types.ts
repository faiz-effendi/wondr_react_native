export interface ApiSuccess<T> {
  success: true;
  data: T;
  server_time: string;
}
export interface ApiErrorBody {
  code: string;
  message: string;
  details?: unknown;
}
export interface ApiFailure {
  success: false;
  error: ApiErrorBody;
  server_time: string;
  server_message?: string;
}
