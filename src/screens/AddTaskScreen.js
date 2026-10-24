import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TasksContext';
import { createTask, getTaskErrorMessage, updateTask } from '../services/taskService';
import { validateTaskInput } from '../utils/validators';
import { formatDateTime } from '../utils/dateUtils';
import FormInput from '../components/FormInput';
import PrimaryButton from '../components/PrimaryButton';
import Chip from '../components/Chip';
import { colors } from '../utils/theme';
import { useNotifications } from '../context/NotificationsContext';
import { getReminderStatus } from '../utils/reminderUtils';

const REMINDER_OPTIONS = [
  { label: 'At deadline', value: 0 },
  { label: '15 min before', value: 15 },
  { label: '30 min before', value: 30 },
  { label: '1 hour before', value: 60 },
  { label: '1 day before', value: 1440 },
];

function defaultDeadline() {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  d.setSeconds(0, 0);
  return d;
}

export default function AddTaskScreen({ navigation, route }) {
  const { user } = useAuth();
  const { tasks } = useTasks();
  const { permission, requestPermission } = useNotifications();//new line
  const taskId = route.params?.taskId;
  const existing = taskId ? tasks.find((t) => t.id === taskId) : null;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [type, setType] = useState(existing?.type ?? 'assignment');
  const [deadline, setDeadline] = useState(existing?.deadline ?? defaultDeadline());
  const [minutesText, setMinutesText] = useState(
    existing ? String(existing.estimatedMinutes) : '60'
  );
  const [importance, setImportance] = useState(existing?.importance ?? 3);
  const [reminder, setReminder] = useState(existing?.reminderMinutes ?? 60);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const pickDate = () => {
    DateTimePickerAndroid.open({
      value: deadline,
      mode: 'date',
      onChange: (event, selected) => {
        if (event.type !== 'set' || !selected) return;
        const next = new Date(deadline);
        next.setFullYear(selected.getFullYear(), selected.getMonth(), selected.getDate());
        setDeadline(next);
      },
    });
  };

  const pickTime = () => {
    DateTimePickerAndroid.open({
      value: deadline,
      mode: 'time',
      is24Hour: false,
      onChange: (event, selected) => {
        if (event.type !== 'set' || !selected) return;
        const next = new Date(deadline);
        next.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
        setDeadline(next);
      },
    });
  };

  const handleSave = async () => {
    const input = {
      title,
      description,
      type,
      deadline,
      estimatedMinutes: Number(minutesText.trim()),
      importance,
      reminderMinutes: reminder,
    };
    const fieldErrors = validateTaskInput(input);
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    setSaving(true);
    try {
      if (taskId) await updateTask(user.uid, taskId, input);
      else await createTask(user.uid, input);
    } catch (error) {
      Alert.alert('Could not save task', getTaskErrorMessage(error));
      setSaving(false);
      return;
    }

    // The task is saved. This is a natural moment to ask for notification permission.
    try {
      if (permission === 'undetermined') await requestPermission();
    } catch (error) {
      console.warn('Permission request failed', error);
    }

    const reminder = getReminderStatus({ ...input, completed: false });
    if (reminder.state === 'passed') {
      Alert.alert(
        'Task saved',
        'The reminder time has already passed, so no reminder will be sent for this task.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } else {
      navigation.goBack();
    }
  };

  const inPast = deadline.getTime() < Date.now();

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <FormInput
          label="Title"
          value={title}
          onChangeText={setTitle}
          error={errors.title}
          autoCapitalize="sentences"
          placeholder="e.g. Database assignment 3"
        />
        <FormInput
          label="Description (optional)"
          value={description}
          onChangeText={setDescription}
          error={errors.description}
          autoCapitalize="sentences"
          multiline
          style={styles.multiline}
          placeholder="Notes, chapters, links..."
        />

        <Text style={styles.label}>Type</Text>
        <View style={styles.chipRow}>
          <Chip label="Assignment" selected={type === 'assignment'} onPress={() => setType('assignment')} />
          <Chip label="Quiz" selected={type === 'quiz'} onPress={() => setType('quiz')} />
        </View>

        <Text style={styles.label}>Deadline</Text>
        <View style={styles.chipRow}>
          <PrimaryButton title={deadline.toLocaleDateString()} variant="secondary" onPress={pickDate} />
          <View style={{ width: 10 }} />
          <PrimaryButton
            title={deadline.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
            variant="secondary"
            onPress={pickTime}
          />
        </View>
        <Text style={styles.hint}>Local time: {formatDateTime(deadline)}</Text>
        {inPast ? (
          <Text style={styles.warning}>This deadline is in the past, so the task will show as overdue.</Text>
        ) : null}
        {errors.deadline ? <Text style={styles.error}>{errors.deadline}</Text> : null}

        <View style={{ height: 14 }} />
        <FormInput
          label="Estimated time (minutes)"
          value={minutesText}
          onChangeText={setMinutesText}
          error={errors.estimatedMinutes}
          keyboardType="number-pad"
          placeholder="60"
        />

        <Text style={styles.label}>Importance (1 = low, 5 = critical)</Text>
        <View style={styles.chipRow}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Chip key={n} label={String(n)} selected={importance === n} onPress={() => setImportance(n)} />
          ))}
        </View>
        {errors.importance ? <Text style={styles.error}>{errors.importance}</Text> : null}

        <Text style={styles.label}>Reminder</Text>
        <View style={styles.chipRow}>
          {REMINDER_OPTIONS.map((opt) => (
            <Chip
              key={opt.value}
              label={opt.label}
              selected={reminder === opt.value}
              onPress={() => setReminder(opt.value)}
            />
          ))}
        </View>
        {errors.reminderMinutes ? <Text style={styles.error}>{errors.reminderMinutes}</Text> : null}

        <View style={{ height: 10 }} />
        <PrimaryButton title={taskId ? 'Save changes' : 'Create task'} onPress={handleSave} loading={saving} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 40 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 },
  multiline: { minHeight: 90, textAlignVertical: 'top', paddingTop: 10 },
  hint: { fontSize: 13, color: colors.muted },
  warning: { fontSize: 13, color: '#B54708', marginTop: 4 },
  error: { fontSize: 13, color: colors.danger, marginTop: 4 },
});