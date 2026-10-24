import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Speech from 'expo-speech';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TasksContext';
import { useNotifications } from '../context/NotificationsContext';
import { deleteTask, getTaskErrorMessage, setTaskCompleted } from '../services/taskService';
import { formatDateTime, formatTaskType, getTaskStatus } from '../utils/dateUtils';
import { getReminderStatus } from '../utils/reminderUtils';
import { buildSpokenReminder } from '../utils/speechText';
import PrimaryButton from '../components/PrimaryButton';
import { colors, statusStyles } from '../utils/theme';

function Row({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

function reminderText(task, permission) {
  const status = getReminderStatus(task);
  switch (status.state) {
    case 'completed':
      return 'Off (task completed)';
    case 'overdue':
      return 'Off (deadline passed)';
    case 'passed':
      return 'Time already passed, no reminder';
    case 'scheduled':
        if (permission === 'granted') return formatDateTime(status.at);
        if (permission === 'unavailable') {
          return `${formatDateTime(status.at)} (reminders unavailable in this app)`;
        }
        return `${formatDateTime(status.at)} (notifications are off)`;
    default:
      return 'Not available';
  }
}

export default function TaskDetailsScreen({ navigation, route }) {
  const { user } = useAuth();
  const { tasks, loading } = useTasks();
  const { permission } = useNotifications();
  const [speaking, setSpeaking] = useState(false);
  const task = tasks.find((t) => t.id === route.params?.taskId);

  // If the task disappears (for example it was deleted), leave this screen.
  useEffect(() => {
    if (!loading && !task) navigation.goBack();
  }, [loading, task, navigation]);

  // Stop talking when leaving this screen.
  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  if (!task) return null;

  const status = statusStyles[getTaskStatus(task)];

  const toggleSpeak = () => {
    if (speaking) {
      Speech.stop();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    Speech.speak(buildSpokenReminder(task), {
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  const toggleComplete = async () => {
    try {
      await setTaskCompleted(user.uid, task.id, !task.completed);
    } catch (error) {
      Alert.alert('Could not update task', getTaskErrorMessage(error));
    }
  };

  const confirmDelete = () => {
    Alert.alert('Delete task?', `"${task.title}" will be permanently deleted.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteTask(user.uid, task.id);
            navigation.goBack();
          } catch (error) {
            Alert.alert('Could not delete task', getTaskErrorMessage(error));
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.badge, { backgroundColor: status.bg }]}>
          <Text style={[styles.badgeText, { color: status.color }]}>{status.label}</Text>
        </View>
        <Text style={styles.title}>{task.title}</Text>
        {task.description ? <Text style={styles.description}>{task.description}</Text> : null}

        <View style={styles.card}>
          <Row label="Type" value={formatTaskType(task.type)} />
          <Row label="Deadline" value={formatDateTime(task.deadline)} />
          <Row label="Estimated time" value={`${task.estimatedMinutes} min`} />
          <Row label="Importance" value={`${task.importance} / 5`} />
          <Row
            label="Reminder setting"
            value={task.reminderMinutes === 0 ? 'At deadline' : `${task.reminderMinutes} min before`}
          />
          <Row label="Reminder fires" value={reminderText(task, permission)} />
        </View>

        <PrimaryButton
          title={speaking ? 'Stop speaking' : 'Speak'}
          variant="secondary"
          onPress={toggleSpeak}
        />
        <View style={styles.gap} />
        <PrimaryButton
          title={task.completed ? 'Mark incomplete' : 'Mark complete'}
          onPress={toggleComplete}
        />
        <View style={styles.gap} />
        <PrimaryButton
          title="Edit"
          variant="secondary"
          onPress={() => navigation.navigate('AddTask', { taskId: task.id })}
        />
        <View style={styles.gap} />
        <PrimaryButton title="Delete" variant="secondary" onPress={confirmDelete} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 40 },
  badge: { alignSelf: 'flex-start', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 10 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  title: { fontSize: 24, fontWeight: '700', color: colors.text },
  description: { fontSize: 15, color: colors.muted, marginTop: 8 },
  card: { backgroundColor: colors.card, borderRadius: 12, padding: 14, marginVertical: 18 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
  rowLabel: { fontSize: 14, color: colors.muted },
  rowValue: { fontSize: 14, color: colors.text, fontWeight: '600', flexShrink: 1, textAlign: 'right', marginLeft: 12 },
  gap: { height: 10 },
});