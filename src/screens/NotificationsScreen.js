import { useCallback, useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNotifications } from '../context/NotificationsContext';
import { getScheduledReminders, sendTestNotification } from '../services/notificationService';
import { formatDateTime } from '../utils/dateUtils';
import PrimaryButton from '../components/PrimaryButton';
import { colors } from '../utils/theme';

const PERMISSION_TEXT = {
    granted: 'Allowed',
    denied: 'Blocked',
    undetermined: 'Not asked yet',
    unavailable: 'Not available in this app',
  };

export default function NotificationsScreen() {
  const { permission, requestPermission } = useNotifications();
  const [reminders, setReminders] = useState([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const loadReminders = useCallback(async () => {
    try {
      setReminders(await getScheduledReminders());
    } catch (error) {
      console.warn('Could not read scheduled reminders', error);
    }
  }, []);

  useEffect(() => {
    loadReminders();
  }, [loadReminders, permission]);

  const handleTest = async () => {
    setBusy(true);
    try {
      await sendTestNotification();
      setMessage(
        'Test notification scheduled for 5 seconds from now. Press the home button to leave the app and watch the notification area.'
      );
    } catch (error) {
      setMessage(`Could not schedule the test notification: ${error.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.label}>Notification permission</Text>
          <Text style={styles.value}>{PERMISSION_TEXT[permission] ?? permission}</Text>

          {permission === 'undetermined' ? (
            <PrimaryButton title="Allow notifications" onPress={requestPermission} />
          ) : null}
          {permission === 'denied' ? (
            <>
              <Text style={styles.hint}>
                Notifications are blocked for this app. Open your phone's settings to allow them.
              </Text>
              <View style={{ height: 8 }} />
              <PrimaryButton title="Open phone settings" onPress={() => Linking.openSettings()} />
            </>
          ) : null}

            {permission === 'unavailable' ? (
              <Text style={styles.hint}>
              Reminders can't run in Expo Go on Android with this Expo version.
              </Text>
          ) : null}

          {permission === 'granted' ? (
            <PrimaryButton title="Send test notification (5 s)" onPress={handleTest} loading={busy} />
          ) : null}
          {message ? <Text style={styles.hint}>{message}</Text> : null}
        </View>

        <View style={styles.headerRow}>
          <Text style={styles.sectionTitle}>Reminders on this phone ({reminders.length})</Text>
          <PrimaryButton title="Refresh" variant="secondary" onPress={loadReminders} />
        </View>
        {reminders.length === 0 ? (
          <Text style={styles.hint}>
            None scheduled. Reminders are created for pending tasks whose reminder time is still ahead.
          </Text>
        ) : null}
        {reminders.map((r) => (
          <View key={r.id} style={styles.item}>
            <Text style={styles.itemTitle} numberOfLines={2}>{r.title}</Text>
            <Text style={styles.hint}>Fires at {r.at ? formatDateTime(new Date(r.at)) : 'unknown time'}</Text>
          </View>
        ))}

        <View style={styles.card}>
          <Text style={styles.label}>Good to know</Text>
          <Text style={styles.hint}>
            Reminders are local notifications scheduled on this phone only. They are not synced to
            other devices and are not Firebase push messages.{'\n\n'}
            Android may delay or skip them when battery saver or manufacturer battery optimization is
            on, so they are not an exact alarm.{'\n\n'}
            In Expo Go they appear as coming from "Expo Go".
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 48 },
  card: { backgroundColor: colors.card, borderRadius: 12, padding: 14, marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 4 },
  value: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 12 },
  hint: { fontSize: 13, color: colors.muted, marginTop: 8 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  sectionTitle: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text, marginRight: 8 },
  item: { backgroundColor: colors.card, borderRadius: 12, padding: 12, marginBottom: 8 },
  itemTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
});