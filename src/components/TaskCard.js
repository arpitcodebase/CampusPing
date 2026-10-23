import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, statusStyles } from '../utils/theme';
import { formatDateTime, formatTaskType, getTaskStatus } from '../utils/dateUtils';

export default function TaskCard({ task, onPress }) {
  const status = statusStyles[getTaskStatus(task)];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed ? { opacity: 0.9 } : null]}
    >
      <View style={styles.topRow}>
        <Text style={[styles.title, task.completed ? styles.done : null]} numberOfLines={2}>
          {task.title}
        </Text>
        <View style={[styles.badge, { backgroundColor: status.bg }]}>
          <Text style={[styles.badgeText, { color: status.color }]}>{status.label}</Text>
        </View>
      </View>
      <Text style={styles.line}>
        {formatTaskType(task.type)} | Due {formatDateTime(task.deadline)}
      </Text>
      <Text style={styles.line}>
        Importance {task.importance}/5 | about {task.estimatedMinutes} min
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 12, padding: 14, marginBottom: 10 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text, marginRight: 8 },
  done: { textDecorationLine: 'line-through', color: colors.muted },
  badge: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  line: { fontSize: 13, color: colors.muted, marginTop: 4 },
});