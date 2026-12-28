import * as Notifications from 'expo-notifications';

const CHANNEL_ID = 'reports';

export interface AppNotification {
  /** A second notification with the same ID replaces the first one. */
  id: string;
  title: string;
  body: string;
  /** Comes back when the user taps it. Everyone who holds the phone can read a notification: no personal data. */
  data: Record<string, unknown>;
}

/** Android only shows a banner for a channel of high importance. Creating it again changes nothing. */
async function createChannel(): Promise<void> {
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Laporan',
    importance: Notifications.AndroidImportance.HIGH,
  });
}

/** Android 13 and up shows its dialog, and only when the app already has a channel. Older versions do not ask. */
export async function requestNotificationPermission(): Promise<void> {
  await createChannel();
  await Notifications.requestPermissionsAsync();
}

/** Shows it at once, also while the app is open. Without the permission nothing appears. */
export async function showNotification({ id, title, body, data }: AppNotification): Promise<void> {
  await createChannel();
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title, body, data },
    trigger: { channelId: CHANNEL_ID },
  });
}

/** Also passes on the tap that started the app. Returns the function that stops listening. */
export function onNotificationTap(listener: (data: Record<string, unknown>) => void): () => void {
  function handle(response: Notifications.NotificationResponse) {
    // Android keeps the last tap: without this, the next listener would get it again.
    Notifications.clearLastNotificationResponse();
    listener(response.notification.request.content.data ?? {});
  }

  const earlier = Notifications.getLastNotificationResponse();
  if (earlier) handle(earlier);
  const subscription = Notifications.addNotificationResponseReceivedListener(handle);
  return () => subscription.remove();
}

/** Removes every notification of this app from the notification panel. */
export async function clearNotifications(): Promise<void> {
  await Notifications.dismissAllNotificationsAsync();
}
