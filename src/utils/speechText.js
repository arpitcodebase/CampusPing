// src/utils/speechText.js
// Builds the sentences that the Speak button and the app-opening summary read out loud.
// Pure and testable.
import { toMillis } from './dateUtils';
import { getTopPriorityTasks } from '../algorithms/priorityScore';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December'];

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function spokenTime(date) {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const h = hours % 12 === 0 ? 12 : hours % 12;
  return minutes === 0 ? `${h} ${suffix}` : `${h}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

function spokenWhen(deadline, now) {
  const diffDays = Math.round((startOfDay(deadline) - startOfDay(now)) / 86400000);
  const time = spokenTime(deadline);
  if (diffDays === 0) return `today at ${time}`;
  if (diffDays === 1) return `tomorrow at ${time}`;
  if (diffDays === -1) return `yesterday at ${time}`;
  if (diffDays > 1 && diffDays < 7) return `on ${WEEKDAYS[deadline.getDay()]} at ${time}`;
  return `on ${WEEKDAYS[deadline.getDay()]}, ${deadline.getDate()} ${MONTHS[deadline.getMonth()]} at ${time}`;
}

export function buildSpokenReminder(task, now = new Date()) {
  const type = task && task.type === 'quiz' ? 'quiz' : 'assignment';
  const title = ((task && task.title) || 'untitled').trim();
  const ms = toMillis(task && task.deadline);

  if (task && task.completed) return `Your ${type}, ${title}, is already completed.`;
  if (!Number.isFinite(ms)) return `Your ${type}, ${title}, has no valid deadline.`;

  const deadline = new Date(ms);
  const when = spokenWhen(deadline, now);
  if (ms < now.getTime()) return `Your ${type}, ${title}, was due ${when} and is now overdue.`;
  return `Your ${type}, ${title}, is due ${when}.`;
}

function plural(count, singular, pluralWord) {
  return count === 1 ? singular : pluralWord;
}

/**
 * The summary that is spoken when the app opens (or when "Speak summary" is tapped).
 * Mentions: pending count, overdue count, due-today count, and the top-priority
 * task from the Min-Heap priority queue.
 */
export function buildBriefing(tasks, now = new Date(), displayName = '') {
  const first = String(displayName || '').trim().split(/\s+/)[0] || 'there';
  const list = Array.isArray(tasks) ? tasks.filter((t) => t && !t.completed) : [];
  const parts = [`Hello ${first}.`];

  if (list.length === 0) {
    parts.push('You have no pending tasks.');
    return parts.join(' ');
  }

  const nowMs = now.getTime();
  const today = startOfDay(now);
  let overdue = 0;
  let dueToday = 0;
  list.forEach((t) => {
    const ms = toMillis(t.deadline);
    if (!Number.isFinite(ms)) return;
    if (ms < nowMs) overdue += 1;
    else if (startOfDay(new Date(ms)) === today) dueToday += 1;
  });

  parts.push(`You have ${list.length} pending ${plural(list.length, 'task', 'tasks')}.`);
  if (overdue > 0) parts.push(`${overdue} ${plural(overdue, 'is', 'are')} overdue.`);
  if (dueToday > 0) parts.push(`${dueToday} ${plural(dueToday, 'is', 'are')} due today.`);

  const top = getTopPriorityTasks(list, 1, now)[0];
  if (top) {
    const task = top.task;
    const type = task.type === 'quiz' ? 'quiz' : 'assignment';
    const title = String(task.title || 'untitled').trim();
    const deadline = new Date(toMillis(task.deadline));
    const when = spokenWhen(deadline, now);
    parts.push(
      deadline.getTime() < nowMs
        ? `Your top priority is the ${type}, ${title}, which was due ${when}.`
        : `Your top priority is the ${type}, ${title}, due ${when}.`
    );
  }
  return parts.join(' ');
}