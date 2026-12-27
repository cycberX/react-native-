import { Platform, Vibration } from 'react-native';

import type { AlertSoundKind } from './alertSound';

export const CHANNEL_ORDERS = 'socialdine-orders';
export const CHANNEL_CALLS = 'socialdine-calls';
export const CHANNEL_UPDATES = 'socialdine-updates';

interface NotificationsModule {
  AndroidImportance: { MAX: number; HIGH: number };
  AndroidNotificationPriority: { MAX: number };
  setNotificationHandler: (handler: {
    handleNotification: () => Promise<{
      shouldShowAlert: boolean;
      shouldPlaySound: boolean;
      shouldSetBadge: boolean;
      shouldShowBanner: boolean;
      shouldShowList: boolean;
    }>;
  }) => void;
  setNotificationChannelAsync: (
    id: string,
    config: Record<string, unknown>
  ) => Promise<unknown>;
  getPermissionsAsync: () => Promise<{ status: string }>;
  requestPermissionsAsync: () => Promise<{ status: string }>;
  scheduleNotificationAsync: (req: {
    content: Record<string, unknown>;
    trigger: null;
  }) => Promise<string>;
}

let initialized = false;
let cachedModule: NotificationsModule | null | undefined;

function getNotificationsModule(): NotificationsModule | null {
  if (cachedModule !== undefined) return cachedModule;
  try {
    // Loaded dynamically so the app compiles cleanly on web or if the native
    // module has not yet been installed/linked in a dev client.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedModule = require('expo-notifications') as NotificationsModule;
  } catch {
    cachedModule = null;
  }
  return cachedModule;
}

/**
 * Configures foreground notification presentation and high-importance Android
 * channels so alerts ring, vibrate, and show heads-up banners reliably.
 */
export async function initDeviceNotifications(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const Notifications = getNotificationsModule();
  if (!Notifications) return false;

  try {
    if (!initialized) {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
          shouldShowBanner: true,
          shouldShowList: true,
        }),
      });
      initialized = true;
    }

    if (Platform.OS === 'android') {
      await Promise.all([
        Notifications.setNotificationChannelAsync(CHANNEL_ORDERS, {
          name: 'Orders & Kitchen',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 120, 250, 120, 300],
          lightColor: '#003629',
          sound: 'default',
          enableVibrate: true,
          showBadge: true,
        }),
        Notifications.setNotificationChannelAsync(CHANNEL_CALLS, {
          name: 'Waiter Calls',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 350, 150, 350, 150, 450],
          lightColor: '#BA1A1A',
          sound: 'default',
          enableVibrate: true,
          showBadge: true,
        }),
        Notifications.setNotificationChannelAsync(CHANNEL_UPDATES, {
          name: 'Billing & Session Updates',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 180, 100, 180],
          lightColor: '#8C4F1A',
          sound: 'default',
          enableVibrate: true,
          showBadge: true,
        }),
      ]);
    }

    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== 'granted') {
      const req = await Notifications.requestPermissionsAsync();
      finalStatus = req.status;
    }
    return finalStatus === 'granted';
  } catch {
    return false;
  }
}

/**
 * Triggers an immediate OS-level notification banner with sound & vibration
 * whenever a real-time WebSocket event arrives.
 */
export async function presentOsNotification(opts: {
  kind: AlertSoundKind;
  title: string;
  body?: string;
  isWaiterCall?: boolean;
  data?: Record<string, unknown>;
}): Promise<void> {
  if (Platform.OS === 'web') return;

  try {
    if (opts.isWaiterCall) {
      Vibration.vibrate([0, 350, 150, 350, 150, 450]);
    } else if (opts.kind === 'order' || opts.kind === 'alert') {
      Vibration.vibrate([0, 220, 100, 220]);
    } else {
      Vibration.vibrate(140);
    }

    const Notifications = getNotificationsModule();
    if (!Notifications) return;

    const channelId = opts.isWaiterCall
      ? CHANNEL_CALLS
      : opts.kind === 'order' || opts.kind === 'alert'
      ? CHANNEL_ORDERS
      : CHANNEL_UPDATES;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: opts.title,
        body: opts.body || '',
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.MAX,
        data: opts.data ?? {},
        ...(Platform.OS === 'android' ? { channelId } : {}),
      },
      trigger: null,
    });
  } catch {
    // ignore if notification permissions are denied or unavailable on simulator
  }
}
