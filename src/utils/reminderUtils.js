// src/utils/reminderUtils.js
// Pure helpers about reminders. No Expo, no Firebase: easy to test.
import { toMillis } from './dateUtils';

export const REMINDER_PREFIX = 'task-';

// One reminder per task, with a predictable id. Scheduling with the same id
// replaces the old reminder, and cancelling needs no stored notification id.
export function reminderId(taskId) {
  return `${REMINDER_PREFIX}${taskId}`;
}

// When the reminder should fire (ms), or null if the deadline is invalid.
export function getReminderTime(task) {
  const deadline = toMillis(task && task.deadline);
  if (!Number.isFinite(deadline)) return null;
  const lead =
    Number.isFinite(task.reminderMinutes) && task.reminderMinutes >= 0 ? task.reminderMinutes : 0;
  return deadline - lead * 60 * 1000;
}

/**
 * What should happen to this task's reminder right now?
 *   completed -> no reminder (task is done)
 *   invalid   -> no valid deadline
 *   overdue   -> deadline already passed
 *   passed    -> deadline is ahead, but the reminder time already went by
 *   scheduled -> a reminder should be scheduled for `at`
 */
export function getReminderStatus(task, now = new Date()) {
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  if (!task) return { state: 'invalid', at: null };
  if (task.completed) return { state: 'completed', at: null };
  const deadline = toMillis(task.deadline);
  const at = getReminderTime(task);
  if (!Number.isFinite(deadline) || at === null) return { state: 'invalid', at: null };
  if (deadline <= nowMs) return { state: 'overdue', at: null };
  if (at <= nowMs) return { state: 'passed', at: new Date(at) };
  return { state: 'scheduled', at: new Date(at) };
}

// Changes whenever anything that affects the reminder changes. Stored inside the
// scheduled notification so we can tell whether it is still up to date.
export function reminderSignature(task) {
  return [getReminderTime(task), toMillis(task.deadline), task.title, task.type].join('|');
}