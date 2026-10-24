import { Platform } from 'react-native';
import { mergeSort } from '../algorithms/mergeSort';
import { formatDateTime } from '../utils/dateUtils';
import {
  getReminderStatus,
  reminderId,
  reminderSignature,
  REMINDER_PREFIX,
} from '../utils/reminderUtils';

export const CHANNEL_ID = 'deadline-reminders';

// expo-notifications is loaded lazily, inside a try. In Expo Go on Android the
// package cannot be imported at all (its native module is missing), and a
// normal top-level import would crash the whole app at startup.
// undefined = not tried yet, null = unavailable, otherwise the loaded module.
let cached;

function getNotifications() {
  if (cached !== undefined) return cached;
  try {
    const loaded = require('expo-notifications');
    // How notifications behave while the app is open (banner + sound).
    loaded.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    cached = loaded;
  } catch (error) {
    console.warn(
      'Notifications are unavailable in this app (expected in Expo Go on Android):',
      error && error.message
    );
    cached = null;
  }
  return cached;
}

export function notificationsAvailable() {
  return getNotifications() !== null;
}

// Android needs a notification channel. It must exist before asking for permission.
export async function initNotifications() {
  const N = getNotifications();
  if (!N) return;
  if (Platform.OS === 'android') {
    await N.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Deadline reminders',
      importance: N.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    });
  }
}

// 'granted' | 'denied' | 'undetermined' | 'unavailable'
export async function getPermissionStatus() {
  const N = getNotifications();
  if (!N) return 'unavailable';
  const { status } = await N.getPermissionsAsync();
  return status;
}

export async function requestNotificationPermission() {
  const N = getNotifications();
  if (!N) return 'unavailable';
  await initNotifications();
  const { status } = await N.requestPermissionsAsync();
  return status;
}

function buildContent(task, at) {
  const label = task.type === 'quiz' ? 'Quiz' : 'Assignment';
  return {
    title: `${label} due: ${task.title}`,
    body: `Due ${formatDateTime(task.deadline)}`,
    data: { taskId: task.id, sig: reminderSignature(task), reminderAt: at.getTime() },
  };
}

async function scheduleOne(N, task, at) {
  await N.scheduleNotificationAsync({
    identifier: reminderId(task.id),
    content: buildContent(task, at),
    trigger: {
      type: N.SchedulableTriggerInputTypes.DATE,
      date: at,
      channelId: CHANNEL_ID,
    },
  });
}

async function doSync(tasks) {
  const N = getNotifications();
  if (!N) return;
  const now = new Date();

  // What SHOULD be scheduled: pending tasks whose reminder time is still ahead.
  const desired = new Map();
  for (const task of tasks) {
    const status = getReminderStatus(task, now);
    if (status.state === 'scheduled') desired.set(reminderId(task.id), { task, at: status.at });
  }

  // What IS scheduled on this device (only CampusPing task reminders).
  const scheduled = await N.getAllScheduledNotificationsAsync();
  const existing = new Map();
  for (const n of scheduled) {
    if (n.identifier.startsWith(REMINDER_PREFIX)) existing.set(n.identifier, n);
  }

  // Cancel reminders for tasks that were deleted, completed or are no longer valid.
  for (const id of existing.keys()) {
    if (!desired.has(id)) await N.cancelScheduledNotificationAsync(id);
  }

  // Add missing reminders and replace outdated ones.
  for (const [id, { task, at }] of desired) {
    const current = existing.get(id);
    if (current && current.content?.data?.sig === reminderSignature(task)) continue; // up to date
    if (current) await N.cancelScheduledNotificationAsync(id);
    await scheduleOne(N, task, at);
  }
}

// Runs one sync at a time, so quick successive changes cannot race each other.
let queue = Promise.resolve();
export function syncTaskReminders(tasks) {
  const run = queue.then(() => doSync(tasks));
  queue = run.catch(() => {});
  return run;
}

export async function cancelAllTaskReminders() {
  const N = getNotifications();
  if (!N) return;
  const scheduled = await N.getAllScheduledNotificationsAsync();
  for (const n of scheduled) {
    if (n.identifier.startsWith(REMINDER_PREFIX)) {
      await N.cancelScheduledNotificationAsync(n.identifier);
    }
  }
}

// Reminders currently scheduled on THIS device, soonest first (for the Notifications screen).
export async function getScheduledReminders() {
  const N = getNotifications();
  if (!N) return [];
  const scheduled = await N.getAllScheduledNotificationsAsync();
  const items = scheduled
    .filter((n) => n.identifier.startsWith(REMINDER_PREFIX))
    .map((n) => ({
      id: n.identifier,
      title: n.content.title,
      at: n.content.data?.reminderAt ?? null,
    }));
  return mergeSort(items, (item) => item.at);
}

export async function sendTestNotification() {
  const N = getNotifications();
  if (!N) {
    throw new Error('Notifications are not available in this app (Expo Go on Android).');
  }
  await initNotifications();
  await N.scheduleNotificationAsync({
    identifier: 'test-notification',
    content: {
      title: 'CampusPing test',
      body: 'If you can read this, notifications work on this phone.',
    },
    trigger: {
      type: N.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      channelId: CHANNEL_ID,
    },
  });
}