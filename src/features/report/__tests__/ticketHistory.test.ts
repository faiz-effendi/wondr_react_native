import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { MutationObserver, QueryClient } from '@tanstack/react-query';
import { removeTicketOptions, saveTicketOptions, ticketHistoryKeys, ticketHistoryOptions } from '../reportQueries';

type Fields = Record<string, unknown>;

// A small Firestore: documents by path. The next `mockRefusals` requests fail.
const mockDocuments = new Map<string, Fields>();
let mockRefusals = 0;
let mockClock = 0;
let mockReads = 0;

jest.mock('@/lib/firebase/firestore', () => ({ getDb: () => 'db' }));
jest.mock('@/lib/device/deviceId', () => ({ getDeviceId: async () => 'wondr-android-test' }));
jest.mock('firebase/firestore/lite', () => {
  const connect = () => { if (mockRefusals > 0) { mockRefusals -= 1; throw new Error('unavailable'); } };
  return {
    collection: (_db: string, ...path: string[]) => path.join('/'),
    doc: (parent: string, id: string) => `${parent}/${id}`,
    serverTimestamp: () => (mockClock += 1),
    orderBy: (field: string, direction: string) => ({ field, direction }),
    limit: (count: number) => ({ count }),
    query: (parent: string, order: { field: string; direction: string }, max: { count: number }) => ({ parent, order, max }),
    getDocs: async ({ parent, order, max }: { parent: string; order: { field: string; direction: string }; max: { count: number } }) => {
      connect();
      mockReads += 1;
      const sign = order.direction === 'desc' ? -1 : 1;
      const found = [...mockDocuments].filter(([path]) => path.startsWith(`${parent}/`)).map(([, fields]) => fields)
        .sort((a, b) => sign * (Number(a[order.field]) - Number(b[order.field])));
      return { docs: found.slice(0, max.count).map(fields => ({ data: () => fields })) };
    },
    setDoc: async (path: string, fields: Fields) => { connect(); mockDocuments.set(path, fields); },
    deleteDoc: async (path: string) => { connect(); mockDocuments.delete(path); },
  };
});

const ticket = (n: number) => `TKT-00000000-${String(n).padStart(4, '0')}`;
const path = (n: number) => `guest_ticket_history/wondr-android-test/tickets/${ticket(n)}`;

let client = new QueryClient();
const load = () => client.fetchQuery(ticketHistoryOptions());
const shown = () => client.getQueryData(ticketHistoryOptions().queryKey);
const save = (n: number, status: 'CREATED' | 'COMPLETED' = 'CREATED') =>
  new MutationObserver(client, saveTicketOptions()).mutate({ ticketNumber: ticket(n), status });
const remove = (n: number) => new MutationObserver(client, removeTicketOptions()).mutate(ticket(n));

beforeEach(() => {
  mockDocuments.clear();
  mockRefusals = 0;
  mockClock = 0;
  mockReads = 0;
  client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retryDelay: 1 } } });
});

afterEach(() => client.clear());

describe('saving a number', () => {
  test('stores the number, status and time under the device, and nothing else', async () => {
    // Act
    await save(1);

    // Assert
    expect([...mockDocuments]).toEqual([[path(1), { ticket_number: ticket(1), status: 'CREATED', checked_at: 1 }]]);
  });

  test('updates the status of a number that is already there', async () => {
    // Arrange
    await save(1);

    // Act
    await save(1, 'COMPLETED');

    // Assert
    expect([...mockDocuments.keys()]).toEqual([path(1)]);
    await expect(load()).resolves.toEqual([{ ticketNumber: ticket(1), status: 'COMPLETED' }]);
  });

  test('tries again after a failure, and gives up after the third', async () => {
    // Arrange
    mockRefusals = 2;

    // Act
    await save(1);

    // Assert
    expect([...mockDocuments.keys()]).toEqual([path(1)]);

    // Arrange
    mockRefusals = 3;

    // Act & Assert
    await expect(save(2)).rejects.toThrow('unavailable');
    expect([...mockDocuments.keys()]).toEqual([path(1)]);
  });

  test('marks the list as outdated', async () => {
    // Arrange
    await load();

    // Act
    await save(1);

    // Assert
    expect(client.getQueryState(ticketHistoryKeys.all)?.isInvalidated).toBe(true);
  });
});

describe('the list', () => {
  test('has the five numbers that were checked last, newest first', async () => {
    // Arrange
    for (const n of [1, 2, 3, 4, 5, 6]) await save(n);
    await save(2);

    // Act & Assert
    expect((await load()).map(item => item.ticketNumber)).toEqual([2, 6, 5, 4, 3].map(ticket));
  });

  test('leaves out documents with another shape', async () => {
    // Arrange
    await save(1);
    mockDocuments.set(path(2), { ticket_number: ticket(2), status: 'LOST', checked_at: 9 });
    mockDocuments.set(path(3), { status: 'CREATED', checked_at: 10 });

    // Act & Assert
    await expect(load()).resolves.toEqual([{ ticketNumber: ticket(1), status: 'CREATED' }]);
  });

  test('is read once for repeated visits', async () => {
    // Arrange
    await load();

    // Act
    await load();

    // Assert
    expect(mockReads).toBe(1);
  });
});

describe('removing a number', () => {
  test('removes only that one', async () => {
    // Arrange
    await save(1);
    await save(2);

    // Act
    await remove(1);

    // Assert
    await expect(load()).resolves.toEqual([{ ticketNumber: ticket(2), status: 'CREATED' }]);
  });

  test('keeps the number when it fails', async () => {
    // Arrange
    await save(1);
    await load();
    mockRefusals = 1;

    // Act & Assert
    await expect(remove(1)).rejects.toThrow('unavailable');
    expect(shown()).toEqual([{ ticketNumber: ticket(1), status: 'CREATED' }]);
    expect(mockDocuments.has(path(1))).toBe(true);
  });
});
