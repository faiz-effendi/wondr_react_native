import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { customerAuth, useAuthStore } from '@/features/auth';
import { loginCustomer, logoutCustomer, refreshCustomer } from '@/features/auth/api/customerAuthApi';
import { ApiError } from '@/lib/http/httpClient';
import { queryClient } from '../queryClient';

jest.mock('expo-secure-store', () => ({
  isAvailableAsync: async () => true,
  getItemAsync: async () => null,
  setItemAsync: async () => undefined,
  deleteItemAsync: async () => undefined,
}));
jest.mock('@/features/auth/api/customerAuthApi', () => ({
  loginCustomer: jest.fn(),
  refreshCustomer: jest.fn(),
  logoutCustomer: jest.fn(),
}));

const KEY = ['private'];
const signedIn = () => useAuthStore.getState().getAuth().signedIn;

beforeEach(async () => {
  jest.mocked(logoutCustomer).mockResolvedValue(undefined);
  jest.mocked(loginCustomer).mockResolvedValue({
    accessToken: 'access-1', refreshToken: 'refresh-1', expiresAt: Date.now() + 900_000,
  });
  await customerAuth.signIn({ phone: '081200000000', password: 'fake-password' });
  queryClient.setQueryData(KEY, 'data of customer A');
});

afterEach(async () => {
  await customerAuth.signOut();
  queryClient.clear();
});

describe('the query cache is emptied when the session ends', () => {
  it('by Keluar', () => {
    customerAuth.lock();
    expect(queryClient.getQueryData(KEY)).toBeUndefined();
  });

  it('by Log out, before the promise settles', async () => {
    const done = customerAuth.signOut();
    expect(queryClient.getQueryData(KEY)).toBeUndefined();
    await done;
  });

  it('by the server', async () => {
    jest.mocked(refreshCustomer).mockRejectedValueOnce(new ApiError(401, 'UNAUTHORIZED', 'Refused'));
    await expect(customerAuth.getAccessToken('access-1')).rejects.toMatchObject({ status: 401 });
    expect(signedIn()).toBe(false);
    expect(queryClient.getQueryData(KEY)).toBeUndefined();
  });

  it('and a reply that arrives later is not stored', async () => {
    let reply: (data: string) => void = () => undefined;
    let signal: AbortSignal | undefined;
    const request = queryClient.fetchQuery({
      queryKey: ['late'],
      queryFn: context => {
        signal = context.signal;
        return new Promise<string>(resolve => { reply = resolve; });
      },
    }).catch(() => undefined);
    customerAuth.lock();
    expect(signal?.aborted).toBe(true);
    reply('data of customer A');
    await request;
    expect(queryClient.getQueryCache().getAll()).toEqual([]);
  });
});

it('keeps the cache while the session stays open', () => {
  useAuthStore.getState().setAuth({ biometricsEnabled: true });
  expect(queryClient.getQueryData(KEY)).toBe('data of customer A');
});
