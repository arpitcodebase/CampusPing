import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TasksContext';
import { buildSchedule, generateWindows } from '../algorithms/greedyScheduler';
import PrimaryButton from '../components/PrimaryButton';
import Chip from '../components/Chip';
import { colors } from '../utils/theme';

const DEFAULT_SETTINGS = { startMinutes: 18 * 60, endMinutes: 21 * 60, days: 7 };
const DAY_OPTIONS = [3, 7, 14];

function formatClock(minutes) {
  const d = new Date();
  d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function formatMs(ms) {
  return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function formatDuration(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

function reasonText(item, days) {
  switch (item.reason) {
    case 'invalid-duration':
      return 'Needs a valid estimated time. Edit the task and set its minutes.';
    case 'invalid-deadline':
      return 'Has no valid deadline.';
    case 'overdue':
      return 'Its deadline has already passed.';
    default:
      return `Needs ${item.neededMinutes} min, but only ${item.availableMinutes} min of study time is free before its deadline within the next ${days} planned days.`;
  }
}

function isValidSettings(s) {
  return (
    s &&
    Number.isInteger(s.startMinutes) &&
    Number.isInteger(s.endMinutes) &&
    DAY_OPTIONS.includes(s.days)
  );
}

export default function StudyScheduleScreen({ navigation }) {
  const { user } = useAuth();
  const { tasks, loading } = useTasks();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [refreshKey, setRefreshKey] = useState(0);
  const storageKey = `campusping:studySettings:${user?.uid}`;

  // Load saved settings (a small local preference).
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(storageKey);
        if (raw && active) {
          const saved = JSON.parse(raw);
          if (isValidSettings(saved)) setSettings(saved);
        }
      } catch (error) {
        console.warn('Could not load study settings', error);
      }
    })();
    return () => {
      active = false;
    };
  }, [storageKey]);

  const updateSettings = (patch) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    AsyncStorage.setItem(storageKey, JSON.stringify(next)).catch((error) =>
      console.warn('Could not save study settings', error)
    );
  };

  const pickTime = (field) => {
    const base = new Date();
    base.setHours(Math.floor(settings[field] / 60), settings[field] % 60, 0, 0);
    DateTimePickerAndroid.open({
      value: base,
      mode: 'time',
      is24Hour: false,
      onChange: (event, selected) => {
        if (event.type !== 'set' || !selected) return;
        updateSettings({ [field]: selected.getHours() * 60 + selected.getMinutes() });
      },
    });
  };

  const settingsValid = settings.endMinutes > settings.startMinutes;

  // Greedy (Earliest Deadline First) study plan.
  const plan = useMemo(() => {
    if (!settingsValid) return null;
    const now = new Date();
    const windows = generateWindows({
      now,
      startMinutes: settings.startMinutes,
      endMinutes: settings.endMinutes,
      days: settings.days,
    });
    return {
      ...buildSchedule({ tasks, windows, now }),
      windowMinutes: Math.round(windows.reduce((sum, w) => sum + (w.end - w.start), 0) / 60000),
    };
  }, [tasks, settings, settingsValid, refreshKey]);

  // Group the chronological timeline by calendar day.
  const dayGroups = useMemo(() => {
    const groups = [];
    if (!plan) return groups;
    plan.timeline.forEach((entry) => {
      const key = new Date(entry.start).toDateString();
      const last = groups[groups.length - 1];
      if (last && last.key === key) last.entries.push(entry);
      else {
        groups.push({
          key,
          label: new Date(entry.start).toLocaleDateString([], {
            weekday: 'long',
            day: 'numeric',
            month: 'short',
          }),
          entries: [entry],
        });
      }
    });
    return groups;
  }, [plan]);

  const pendingCount = plan ? plan.scheduled.length + plan.unscheduled.length : 0;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>Your study time</Text>
        <View style={styles.card}>
          <Text style={styles.label}>Study every day from</Text>
          <View style={styles.row}>
            <View style={styles.flex}>
              <PrimaryButton
                title={formatClock(settings.startMinutes)}
                variant="secondary"
                onPress={() => pickTime('startMinutes')}
              />
            </View>
            <Text style={styles.to}>to</Text>
            <View style={styles.flex}>
              <PrimaryButton
                title={formatClock(settings.endMinutes)}
                variant="secondary"
                onPress={() => pickTime('endMinutes')}
              />
            </View>
          </View>
          {!settingsValid ? (
            <Text style={styles.error}>The end time must be later than the start time.</Text>
          ) : null}

          <Text style={[styles.label, { marginTop: 12 }]}>Plan ahead for</Text>
          <View style={styles.row}>
            {DAY_OPTIONS.map((d) => (
              <Chip
                key={d}
                label={`${d} days`}
                selected={settings.days === d}
                onPress={() => updateSettings({ days: d })}
              />
            ))}
          </View>
          <Text style={styles.hint}>Times use your phone's local timezone.</Text>
        </View>

        {loading ? <Text style={styles.hint}>Loading your tasks...</Text> : null}

        {plan ? (
          <>
            <View style={styles.summaryRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionTitle}>Your plan</Text>
                <Text style={styles.hint}>
                  {plan.scheduled.length} of {pendingCount} pending task
                  {pendingCount === 1 ? '' : 's'} scheduled | {formatDuration(plan.scheduledMinutes)} of
                  study | {formatDuration(plan.windowMinutes)} available
                </Text>
              </View>
              <PrimaryButton
                title="Refresh"
                variant="secondary"
                onPress={() => setRefreshKey((k) => k + 1)}
              />
            </View>

            {!loading && pendingCount === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>Nothing to plan</Text>
                <Text style={styles.hint}>You have no pending tasks. Add a task to get a study plan.</Text>
              </View>
            ) : null}

            {dayGroups.map((group) => (
              <View key={group.key} style={styles.dayGroup}>
                <Text style={styles.dayLabel}>{group.label}</Text>
                {group.entries.map((entry) => (
                  <Pressable
                    key={`${entry.task.id}-${entry.part}`}
                    accessibilityRole="button"
                    onPress={() => navigation.navigate('TaskDetails', { taskId: entry.task.id })}
                    style={({ pressed }) => [styles.block, pressed ? { opacity: 0.9 } : null]}
                  >
                    <Text style={styles.blockTime}>
                      {formatMs(entry.start)} - {formatMs(entry.end)}
                    </Text>
                    <Text style={styles.blockTitle} numberOfLines={2}>
                      {entry.task.title}
                      {entry.parts > 1 ? `  (part ${entry.part} of ${entry.parts})` : ''}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ))}

            {plan.unscheduled.length > 0 ? (
              <View style={styles.dayGroup}>
                <Text style={[styles.dayLabel, { color: colors.danger }]}>
                  Could not be scheduled ({plan.unscheduled.length})
                </Text>
                {plan.unscheduled.map((item) => (
                  <Pressable
                    key={item.task.id}
                    accessibilityRole="button"
                    onPress={() => navigation.navigate('TaskDetails', { taskId: item.task.id })}
                    style={({ pressed }) => [styles.block, styles.blockBad, pressed ? { opacity: 0.9 } : null]}
                  >
                    <Text style={styles.blockTitle} numberOfLines={2}>{item.task.title}</Text>
                    <Text style={styles.reason}>{reasonText(item, settings.days)}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            <View style={styles.card}>
              <Text style={styles.label}>How this plan is made</Text>
              <Text style={styles.hint}>
                Greedy scheduling, Earliest Deadline First: tasks are sorted by deadline with Merge
                Sort (ties go to the more important task) and placed in the earliest free study time.
                A task is split across sessions if needed, and never placed after its deadline.
                {'\n\n'}
                Limits: this finds a full plan whenever one exists, but when time is short it is only
                a heuristic. It can leave out more tasks than the best possible plan, and importance
                only breaks ties. It is a suggestion, not a guarantee.
              </Text>
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 48 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 4 },
  card: { backgroundColor: colors.card, borderRadius: 12, padding: 14, marginBottom: 16, marginTop: 8 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  flex: { flex: 1 },
  to: { marginHorizontal: 10, color: colors.muted },
  hint: { fontSize: 13, color: colors.muted },
  error: { fontSize: 13, color: colors.danger, marginTop: 6 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  empty: { alignItems: 'center', padding: 24 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: colors.text, marginBottom: 4 },
  dayGroup: { marginBottom: 12 },
  dayLabel: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 6 },
  block: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  blockBad: { borderLeftColor: colors.danger },
  blockTime: { fontSize: 13, fontWeight: '600', color: colors.primary, marginBottom: 2 },
  blockTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  reason: { fontSize: 13, color: colors.muted, marginTop: 4 },
});