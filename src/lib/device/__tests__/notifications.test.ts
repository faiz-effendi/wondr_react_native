import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import * as Notifications from 'expo-notifications';
import { clearNotifications, onNotificationTap, requestNotificationPermission, showNotification } from '../notifications';

const mockSteps: string[] = [];
jest.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 6 },
  setNotificationChannelAsync: jest.fn(async () => { mockSteps.push('channel'); }),
  requestPermissionsAsync: jest.fn(async () => { mockSteps.push('permission'); }),
  scheduleNotificationAsync: jest.fn(async () => { mockSteps.push('show'); }),
  dismissAllNotificationsAsync: jest.fn(async () => undefined),
  getLastNotificationResponse: jest.fn(() => null),
  clearLastNotificationResponse: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(),
}));

const remove = jest.fn();
const addTapListener = jest.mocked(Notifications.addNotificationResponseReceivedListener);
const lastTap = jest.mocked(Notifications.getLastNotificationResponse);
const tapWith = (data: Record<string, unknown> | null) =>
  ({ notification: { request: { content: { data } } } }) as Notifications.NotificationResponse;

beforeEach(() => {
  jest.clearAllMocks();
  mockSteps.length = 0;
  lastTap.mockReturnValue(null);
  addTapListener.mockReturnValue({ remove });
});

test('the permission is asked after the channel exists, or Android 13 shows no dialog', async () => {
  // Act
  await requestNotificationPermission();

  // Assert
  expect(mockSteps).toEqual(['channel', 'permission']);
});

test('a notification is shown at once, in a channel that is important enough for a banner', async () => {
  // Act
  await showNotification({ id: 'a', title: 'Judul', body: 'Isi', data: { n: 1 } });

  // Assert
  expect(mockSteps).toEqual(['channel', 'show']);
  expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith('reports', { name: 'Laporan', importance: 6 });
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith({
    identifier: 'a',
    content: { title: 'Judul', body: 'Isi', data: { n: 1 } },
    trigger: { channelId: 'reports' },
  });
});

test('clearing removes every notification from the panel', async () => {
  // Act
  await clearNotifications();

  // Assert
  expect(Notifications.dismissAllNotificationsAsync).toHaveBeenCalledTimes(1);
});

describe('onNotificationTap', () => {
  test('passes on the data of a tap, until it is stopped', () => {
    // Arrange
    const listener = jest.fn();
    const stop = onNotificationTap(listener);
    expect(listener).not.toHaveBeenCalled();

    // Act
    addTapListener.mock.calls[0]?.[0](tapWith({ n: 1 }));

    // Assert
    expect(listener.mock.calls).toEqual([[{ n: 1 }]]);

    // Act
    stop();

    // Assert
    expect(remove).toHaveBeenCalledTimes(1);
  });

  test('passes on the tap that started the app once, and forgets it', () => {
    // Arrange
    const listener = jest.fn();
    lastTap.mockReturnValue(tapWith({ n: 2 }));

    // Act
    onNotificationTap(listener);

    // Assert
    expect(listener.mock.calls).toEqual([[{ n: 2 }]]);
    expect(Notifications.clearLastNotificationResponse).toHaveBeenCalledTimes(1);
  });

  test('gives empty data for a notification without any', () => {
    // Arrange
    const listener = jest.fn();
    lastTap.mockReturnValue(tapWith(null));

    // Act
    onNotificationTap(listener);

    // Assert
    expect(listener).toHaveBeenCalledWith({});
  });
});
