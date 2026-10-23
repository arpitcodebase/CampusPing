import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../utils/theme';
import { formatDateTime } from '../utils/dateUtils';

export default function FocusList({ items, onPressTask }) {
  return (
    <View>
      {items.map(({ task, score }, index) => (
        <Pressable
          key={task.id}
          accessibilityRole="button"
          onPress={() => onPressTask(task)}
          style={({ pressed }) => [styles.row, pressed ? { opacity: 0.9 } : null]}
        >
          <View style={styles.rank}>
            <Text style={styles.rankText}>{index + 1}</Text>
          </View>
          <View style={styles.body}>
            <Text style={styles.title} numberOfLines={1}>{task.title}</Text>
            <Text style={styles.line}>Due {formatDateTime(task.deadline)}</Text>
          </View>
          <Text style={styles.score}>score {score.toFixed(1)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    minHeight: 56,
  },
  rank: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primaryBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rankText: { fontSize: 14, fontWeight: '700', color: colors.primary },
  body: { flex: 1 },
  title: { fontSize: 15, fontWeight: '700', color: colors.text },
  line: { fontSize: 12, color: colors.muted, marginTop: 2 },
  score: { fontSize: 12, fontWeight: '600', color: colors.muted, marginLeft: 8 },
});