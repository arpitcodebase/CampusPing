import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { useAuth } from './AuthContext';
import { useTasks } from './TasksContext';
import {
  getPermissionStatus,
  initNotifications,
  requestNotificationPermission,
  syncTaskReminders,
} from '../services/notificationService';

const NotificationsContext = createContext({
  permission: 'undetermined',
  refreshPermission: async () => {},
  requestPermission: async () => 'undetermined',
});

export function NotificationsProvider({ children }) {
  const { user } = useAuth();
  const { tasks, loading, error, fromCache } = useTasks();
  const [permission, setPermission] = useState('undetermined');

  const refreshPermission = useCallback(async () => {
    try {
      setPermission(await getPermissionStatus());
    } catch (err) {
      console.warn('Could not read notification permission', err);
    }
  }, []);

  const requestPermission = useCallback(async () => {
    try {
      const status = await requestNotificationPermission();
      setPermission(status);
      return status;
    } catch (err) {
      console.warn('Could not request notification permission', err);
      return 'undetermined';
    }
  }, []);

  // At startup: create the Android channel, then read the permission.
  // Re-read it whenever the app returns to the foreground (the user may have
  // changed it in the phone's settings).
  useEffect(() => {
    initNotifications().then(refreshPermission).catch((err) => console.warn(err));
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshPermission();
    });
    return () => subscription.remove();
  }, [refreshPermission]);

  // Keep this device's reminders in line with the task list.
  useEffect(() => {
    if (!user || permission !== 'granted') return;
    if (loading || error) return;
    // An empty result that came from the local cache may just mean "not loaded yet".
    if (fromCache && tasks.length === 0) return;
    syncTaskReminders(tasks).catch((err) => console.warn('Reminder sync failed', err));
  }, [user, permission, loading, error, fromCache, tasks]);

  const value = useMemo(
    () => ({ permission, refreshPermission, requestPermission }),
    [permission, refreshPermission, requestPermission]
  );

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export function useNotifications() {
  return useContext(NotificationsContext);
}