import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TasksContext';
import { logoutUser } from '../services/authService';
import { getTaskStatus } from '../utils/dateUtils';
import { getTopPriorityTasks } from '../algorithms/priorityScore';
import FormInput from '../components/FormInput';
import PrimaryButton from '../components/PrimaryButton';
import Chip from '../components/Chip';
import TaskCard from '../components/TaskCard';
import FocusList from '../components/FocusList';
import { colors } from '../utils/theme';
import { useAutoBriefing } from '../hooks/useAutoBriefing';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'completed', label: 'Completed' },
  { key: 'overdue', label: 'Overdue' },
];

function StatCard({ label, value, color }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function DashboardScreen({ navigation }) {
  const { user } = useAuth();
  const { tasks, loading, error, fromCache } = useTasks();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const autoSpeak = useAutoBriefing();
  const [newestFirst, setNewestFirst] = useState(false);
  const [showFullQueue, setShowFullQueue] = useState(false);

  const stats = useMemo(() => {
    const now = new Date();
    let completed = 0;
    let overdue = 0;
    tasks.forEach((t) => {
      if (t.completed) completed += 1;
      else if (getTaskStatus(t, now) === 'overdue') overdue += 1;
    });
    return { total: tasks.length, completed, pending: tasks.length - completed, overdue };
  }, [tasks]);

  // Min-Heap priority queue: the most urgent pending tasks, most urgent first.
  const queue = useMemo(
    () => getTopPriorityTasks(tasks, showFullQueue ? Infinity : 3, new Date()),
    [tasks, showFullQueue]
  );

  const visibleTasks = useMemo(() => {
    const now = new Date();
    const needle = search.trim().toLowerCase();
    const filtered = tasks.filter((t) => {
      if (needle && !t.title.toLowerCase().includes(needle)) return false;
      const status = getTaskStatus(t, now);
      if (filter === 'pending') return !t.completed;
      if (filter === 'completed') return t.completed;
      if (filter === 'overdue') return status === 'overdue';
      return true;
    });
    // tasks is already sorted ascending by Merge Sort; reverse for latest-first.
    return newestFirst ? filtered.reverse() : filtered;
  }, [tasks, search, filter, newestFirst]);

  const openTask = (task) => navigation.navigate('TaskDetails', { taskId: task.id });

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.hello}>Hello, {user?.displayName || 'student'}</Text>
            <Text style={styles.sub}>
              Your deadlines{fromCache ? ' (offline - will sync)' : ''}
            </Text>
          </View>
          <PrimaryButton title="Log out" variant="secondary" onPress={logoutUser} />
        </View>
        <View style={styles.chipRow}>
          <Chip
            label={autoSpeak.enabled ? 'Auto-speak: On' : 'Auto-speak: Off'}
            selected={autoSpeak.enabled}
            onPress={() => autoSpeak.setEnabled(!autoSpeak.enabled)}
          />
          <Chip label="Speak summary" selected={false} onPress={autoSpeak.speakNow} />
        </View>

        
        <View style={styles.statsRow}>
          <StatCard label="Total" value={stats.total} color={colors.text} />
          <StatCard label="Pending" value={stats.pending} color={colors.primary} />
          <StatCard label="Done" value={stats.completed} color="#067647" />
          <StatCard label="Overdue" value={stats.overdue} color={colors.danger} />
        </View>

        <PrimaryButton title="+ Add task" onPress={() => navigation.navigate('AddTask')} />
        <View style={{ height: 10 }} />
        <PrimaryButton
          title="Search by deadline"
          variant="secondary"
          onPress={() => navigation.navigate('DeadlineSearch')}
        />
        <View style={{ height: 10 }} />
        <PrimaryButton
          title="Study schedule"
          variant="secondary"
          onPress={() => navigation.navigate('StudySchedule')}
        />
        <View style={{ height: 10 }} />
        <PrimaryButton
          title="Notifications & reminders"
          variant="secondary"
          onPress={() => navigation.navigate('Notifications')}
        />

        {queue.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Focus now</Text>
            <Text style={styles.algoNote}>
              Min-Heap priority queue. Score = hours left - hours of work - 6 x importance
              (lower = more urgent).
            </Text>
            <FocusList items={queue} onPressTask={openTask} />
            {stats.pending > 3 ? (
              <View style={styles.chipRow}>
                <Chip
                  label={showFullQueue ? 'Show top 3 only' : `Show full queue (${stats.pending})`}
                  selected={showFullQueue}
                  onPress={() => setShowFullQueue((v) => !v)}
                />
              </View>
            ) : null}
          </View>
        ) : null}

        <View style={{ height: 16 }} />
        <FormInput
          label="Search"
          value={search}
          onChangeText={setSearch}
          placeholder="Search by title"
          autoCapitalize="none"
        />
        <View style={styles.chipRow}>
          {FILTERS.map((f) => (
            <Chip key={f.key} label={f.label} selected={filter === f.key} onPress={() => setFilter(f.key)} />
          ))}
        </View>

        <View style={styles.chipRow}>
          <Chip
            label={newestFirst ? 'Latest deadline first' : 'Earliest deadline first'}
            selected
            onPress={() => setNewestFirst((v) => !v)}
          />
        </View>
        <Text style={styles.algoNote}>Sorted by deadline using Merge Sort, O(n log n)</Text>

        {loading ? <Text style={styles.sub}>Loading your tasks...</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        {!loading && tasks.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No tasks yet</Text>
            <Text style={styles.sub}>Tap "+ Add task" to add your first assignment or quiz.</Text>
          </View>
        ) : null}
        {!loading && tasks.length > 0 && visibleTasks.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No matching tasks</Text>
            <Text style={styles.sub}>Try a different search or filter.</Text>
          </View>
        ) : null}

        {visibleTasks.map((task) => (
          <TaskCard key={task.id} task={task} onPress={() => openTask(task)} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 48 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  hello: { fontSize: 22, fontWeight: '700', color: colors.text },
  sub: { fontSize: 13, color: colors.muted },
  statsRow: { flexDirection: 'row', marginBottom: 16 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: 12, padding: 10, marginRight: 8, alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: '700' },
  statLabel: { fontSize: 12, color: colors.muted },
  section: { marginTop: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 2 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap' },
  algoNote: { fontSize: 12, color: colors.muted, marginBottom: 10 },
  error: { color: colors.danger, fontSize: 14, marginBottom: 8 },
  empty: { alignItems: 'center', padding: 24 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: colors.text, marginBottom: 4 },
});