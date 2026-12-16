import { WONDR_AUTH_BASE_URL } from '@/lib/config/env';
import { getDeviceId } from '@/lib/device/deviceId';
import { ApiError, apiRequest } from '@/lib/http/httpClient';

export interface CustomerCredentials {
  phone: string;
  password: string;
}

export interface CustomerSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

function authRequest(path: string, body: object): Promise<unknown> {
  return apiRequest(`/wondr/auth/${path}`, {
    method: 'POST', baseUrl: WONDR_AUTH_BASE_URL, responseFormat: 'json', body,
  });
}

function readSession(reply: unknown): CustomerSession {
  if (typeof reply === 'object' && reply !== null) {
    const accessToken: unknown = Reflect.get(reply, 'access_token');
    const refreshToken: unknown = Reflect.get(reply, 'refresh_token');
    const tokenType: unknown = Reflect.get(reply, 'token_type');
    const ttl: unknown = Reflect.get(reply, 'expires_in');
    if (typeof accessToken === 'string' && accessToken.length > 0
      && typeof refreshToken === 'string' && refreshToken.length > 0
      && tokenType === 'Bearer' && typeof ttl === 'number' && Number.isFinite(ttl) && ttl > 0) {
      return { accessToken, refreshToken, expiresAt: Date.now() + ttl * 1000 };
    }
  }
  throw new ApiError(200, 'INVALID_AUTH_RESPONSE', 'Invalid customer session response');
}

export async function loginCustomer({ phone, password }: CustomerCredentials): Promise<CustomerSession> {
  return readSession(await authRequest('login', { phone, password, device_id: await getDeviceId() }));
}

export async function refreshCustomer(refreshToken: string): Promise<CustomerSession> {
  return readSession(await authRequest('refresh', { refresh_token: refreshToken, device_id: await getDeviceId() }));
}

export async function logoutCustomer(refreshToken: string): Promise<void> {
  const reply = await authRequest('logout', { refresh_token: refreshToken });
  if (typeof reply !== 'object' || reply === null || Reflect.get(reply, 'revoked') !== true) {
    throw new ApiError(200, 'INVALID_AUTH_RESPONSE', 'Customer session revocation was not confirmed');
  }
}
