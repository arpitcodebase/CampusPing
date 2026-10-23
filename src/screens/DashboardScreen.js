import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { logoutUser } from '../services/authService';
import {
  createTask,
  deleteTask,
  getTaskErrorMessage,
  setTaskCompleted,
  subscribeToTasks,
} from '../services/taskService';
import { runSecurityChecks } from '../dev/securityChecks';
import { formatDateTime, isOverdue } from '../utils/dateUtils';
import PrimaryButton from '../components/PrimaryButton';
import { colors } from '../utils/theme';

export default function DashboardScreen() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fromCache, setFromCache] = useState(false);
  const [error, setError] = useState('');
  const [checkResults, setCheckResults] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return undefined;
    const unsubscribe = subscribeToTasks(
      user.uid,
      (list, meta) => {
        setTasks(list);
        setFromCache(meta.fromCache);
        setLoading(false);
        setError('');
      },
      (err) => {
        setError(getTaskErrorMessage(err));
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [user]);

  const addSample = async () => {
    setBusy(true);
    try {
      await createTask(user.uid, {
        title: 'Sample: Database assignment',
        description: '',
        type: 'assignment',
        deadline: new Date(Date.now() + 24 * 60 * 60 * 1000),
        estimatedMinutes: 90,
        importance: 4,
        reminderMinutes: 60,
      });
    } catch (err) {
      Alert.alert('Could not add task', err.fieldErrors ? 'Invalid data' : getTaskErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const runChecks = async () => {
    setBusy(true);
    setCheckResults(['Running...']);
    setCheckResults(await runSecurityChecks(user.uid, tasks[0]));
    setBusy(false);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Hello, {user?.displayName || 'student'}</Text>
        <Text style={styles.note}>Temporary data-layer test screen</Text>

        <PrimaryButton title="Add sample task" onPress={addSample} loading={busy} />
        <View style={styles.gap} />
        <PrimaryButton title="Run security checks" onPress={runChecks} disabled={busy} variant="secondary" />

        {checkResults.length > 0 && (
          <View style={styles.card}>
            {checkResults.map((line, i) => (
              <Text key={i} style={[styles.result, line.startsWith('PASS') ? styles.pass : styles.bad]}>
                {line}
              </Text>
            ))}
          </View>
        )}

        <Text style={styles.section}>
          Tasks ({tasks.length}){fromCache ? ' - offline/cached' : ''}
        </Text>
        {loading ? <Text style={styles.note}>Loading...</Text> : null}
        {error ? <Text style={styles.bad}>{error}</Text> : null}
        {!loading && tasks.length === 0 ? (
          <Text style={styles.note}>No tasks yet. Add a sample task.</Text>
        ) : null}

        {tasks.map((task) => (
          <View key={task.id} style={styles.card}>
            <Text style={styles.taskTitle}>{task.title}</Text>
            <Text style={styles.line}>
              {task.type} | due {formatDateTime(task.deadline)}
            </Text>
            <Text style={[styles.line, isOverdue(task) ? styles.bad : null]}>
              {task.completed ? 'Completed' : isOverdue(task) ? 'OVERDUE' : 'Pending'} | importance {task.importance} | {task.estimatedMinutes} min
            </Text>
            <View style={styles.row}>
              <View style={styles.flex}>
                <PrimaryButton
                  title={task.completed ? 'Mark incomplete' : 'Mark complete'}
                  variant="secondary"
                  onPress={() => setTaskCompleted(user.uid, task.id, !task.completed)}
                />
              </View>
              <View style={styles.gapH} />
              <View style={styles.flex}>
                <PrimaryButton
                  title="Delete"
                  variant="secondary"
                  onPress={() => deleteTask(user.uid, task.id)}
                />
              </View>
            </View>
          </View>
        ))}

        <View style={styles.gap} />
        <PrimaryButton title="Log out" onPress={logoutUser} variant="secondary" />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { padding: 20, paddingBottom: 48 },
  title: { fontSize: 24, fontWeight: '700', color: colors.text },
  note: { fontSize: 13, color: colors.muted, marginBottom: 14 },
  section: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: 20, marginBottom: 8 },
  card: { backgroundColor: colors.card, borderRadius: 10, padding: 12, marginTop: 10 },
  taskTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  line: { fontSize: 13, color: colors.muted, marginTop: 2 },
  result: { fontSize: 13, marginBottom: 4 },
  pass: { color: colors.success },
  bad: { color: colors.danger, fontSize: 13 },
  row: { flexDirection: 'row', marginTop: 10 },
  flex: { flex: 1 },
  gap: { height: 10 },
  gapH: { width: 8 },
});