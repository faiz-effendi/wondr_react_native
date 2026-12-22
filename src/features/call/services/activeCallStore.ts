import { getSecureItem, removeSecureItem, setSecureItem } from '@/lib/storage/secureStorage';

export interface ActiveCall {
  uuid: string;
  callToken: string;
  expiresAt: string;
}

function isActiveCall(value: unknown): value is ActiveCall {
  if (typeof value !== 'object' || value === null) return false;
  return ['uuid', 'callToken', 'expiresAt'].every(key => typeof Reflect.get(value, key) === 'string');
}

/** Lets the app rejoin its own call after a 409 on start (e.g. the app was killed mid-call). */
export async function saveActiveCall(call: ActiveCall): Promise<void> {
  await setSecureItem('activeCall', JSON.stringify(call));
}

export async function loadActiveCall(): Promise<ActiveCall | null> {
  const raw = await getSecureItem('activeCall');
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isActiveCall(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function clearActiveCall(): Promise<void> {
  await removeSecureItem('activeCall');
}
