import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useTasks } from '../context/TasksContext';
import { findAllByKey, findInRange } from '../algorithms/binarySearch';
import { formatDateTime, toMillis } from '../utils/dateUtils';
import PrimaryButton from '../components/PrimaryButton';
import Chip from '../components/Chip';
import TaskCard from '../components/TaskCard';
import { colors } from '../utils/theme';

function nowToTheMinute() {
  const d = new Date();
  d.setSeconds(0, 0);
  return d;
}

const deadlineKey = (task) => toMillis(task.deadline);

export default function DeadlineSearchScreen({ navigation }) {
  // tasks is already sorted by deadline (Merge Sort in TasksContext),
  // which is what Binary Search requires.
  const { tasks } = useTasks();
  const [when, setWhen] = useState(nowToTheMinute());
  const [mode, setMode] = useState('exact'); // 'exact' | 'day'
  const [result, setResult] = useState(null);

  const pickDate = () => {
    DateTimePickerAndroid.open({
      value: when,
      mode: 'date',
      onChange: (event, selected) => {
        if (event.type !== 'set' || !selected) return;
        const next = new Date(when);
        next.setFullYear(selected.getFullYear(), selected.getMonth(), selected.getDate());
        setWhen(next);
        setResult(null);
      },
    });
  };

  const pickTime = () => {
    DateTimePickerAndroid.open({
      value: when,
      mode: 'time',
      is24Hour: false,
      onChange: (event, selected) => {
        if (event.type !== 'set' || !selected) return;
        const next = new Date(when);
        next.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
        setWhen(next);
        setResult(null);
      },
    });
  };

  const runSearch = () => {
    if (mode === 'exact') {
      const target = new Date(when);
      target.setSeconds(0, 0);
      setResult({
        matches: findAllByKey(tasks, target.getTime(), deadlineKey),
        label: `exactly ${formatDateTime(target)}`,
      });
    } else {
      const start = new Date(when);
      start.setHours(0, 0, 0, 0);
      const end = new Date(when);
      end.setHours(23, 59, 59, 999);
      setResult({
        matches: findInRange(tasks, start.getTime(), end.getTime(), deadlineKey),
        label: `on ${start.toLocaleDateString()}`,
      });
    }
  };

  const n = tasks.length;
  const steps = n > 0 ? Math.ceil(Math.log2(n + 1)) : 0;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.label}>Search type</Text>
        <View style={styles.chipRow}>
          <Chip
            label="Exact date & time"
            selected={mode === 'exact'}
            onPress={() => { setMode('exact'); setResult(null); }}
          />
          <Chip
            label="Whole day"
            selected={mode === 'day'}
            onPress={() => { setMode('day'); setResult(null); }}
          />
        </View>

        <Text style={styles.label}>{mode === 'exact' ? 'Deadline to find' : 'Day to look at'}</Text>
        <View style={styles.chipRow}>
          <View style={styles.flex}>
            <PrimaryButton title={when.toLocaleDateString()} variant="secondary" onPress={pickDate} />
          </View>
          {mode === 'exact' ? (
            <>
              <View style={{ width: 10 }} />
              <View style={styles.flex}>
                <PrimaryButton
                  title={when.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                  variant="secondary"
                  onPress={pickTime}
                />
              </View>
            </>
          ) : null}
        </View>

        <View style={{ height: 12 }} />
        <PrimaryButton title="Search" onPress={runSearch} />

        <Text style={styles.algoNote}>
          Binary Search on {n} task{n === 1 ? '' : 's'} sorted by Merge Sort: about {steps} comparison
          {steps === 1 ? '' : 's'} per boundary instead of checking all {n}. Cost: O(log n + k) for k matches.
        </Text>

        {result ? (
          <View>
            <Text style={styles.resultTitle}>
              {result.matches.length === 0
                ? `No tasks due ${result.label}`
                : `${result.matches.length} task${result.matches.length === 1 ? '' : 's'} due ${result.label}`}
            </Text>
            {result.matches.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onPress={() => navigation.navigate('TaskDetails', { taskId: task.id })}
              />
            ))}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 40 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 },
  flex: { flex: 1 },
  algoNote: { fontSize: 12, color: colors.muted, marginVertical: 14 },
  resultTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 10 },
});