// Converts Firestore Timestamps, Dates, or numbers into usable values.
export function toDate(value) {
    if (!value) return null;
    if (value instanceof Date) return value;
    if (typeof value.toDate === 'function') return value.toDate();
    return new Date(value);
  }
  
  // Milliseconds since 1970: the comparable key the DAA algorithms will use.
  export function toMillis(value) {
    const date = toDate(value);
    return date ? date.getTime() : NaN;
  }
  
  export function formatDateTime(value) {
    const date = toDate(value);
    if (!date || Number.isNaN(date.getTime())) return 'No deadline';
    return date.toLocaleString([], {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }
  
  // A task is overdue if it is not completed and its deadline has passed.
  export function isOverdue(task, now = new Date()) {
    return !task.completed && toMillis(task.deadline) < now.getTime();
  }


  const URGENT_WINDOW_MS = 24 * 60 * 60 * 1000; // due within 24 hours = "urgent"

// Returns 'completed' | 'overdue' | 'urgent' | 'upcoming'
export function getTaskStatus(task, now = new Date()) {
  if (task.completed) return 'completed';
  const remaining = toMillis(task.deadline) - now.getTime();
  if (remaining < 0) return 'overdue';
  if (remaining <= URGENT_WINDOW_MS) return 'urgent';
  return 'upcoming';
}

export function formatTaskType(type) {
  return type === 'quiz' ? 'Quiz' : 'Assignment';
}