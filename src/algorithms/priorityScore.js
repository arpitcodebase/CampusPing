// src/algorithms/priorityScore.js
import { MinHeap } from './MinHeap';
import { toMillis } from '../utils/dateUtils';

export const IMPORTANCE_WEIGHT_HOURS = 6; // each importance level is worth 6 hours of urgency
export const DEFAULT_MINUTES = 60;        // used when estimatedMinutes is missing/invalid
export const DEFAULT_IMPORTANCE = 3;      // used when importance is missing/invalid
const HOUR_MS = 60 * 60 * 1000;

/**
 * Priority score: LOWER = MORE URGENT.
 *
 *   score = hoursLeft - hoursOfWork - 6 * importance
 *
 *   hoursLeft   = (deadline - now) in hours (negative when overdue)
 *   hoursOfWork = estimatedMinutes / 60
 *   importance  = 1..5
 *
 * (hoursLeft - hoursOfWork) is the "slack": how much spare time remains if
 * you started right now. Less slack means more urgent. The importance term
 * lets an important task outrank a trivial one: each level is worth 6 hours.
 *
 * Returns Infinity when the deadline is missing/invalid (urgency unknown).
 * Time O(1).
 */
export function computePriorityScore(task, now = new Date()) {
  const deadline = toMillis(task && task.deadline);
  if (!Number.isFinite(deadline)) return Infinity;

  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  const hoursLeft = (deadline - nowMs) / HOUR_MS;

  const minutes =
    Number.isFinite(task.estimatedMinutes) && task.estimatedMinutes > 0
      ? task.estimatedMinutes
      : DEFAULT_MINUTES;
  const importance =
    Number.isFinite(task.importance) && task.importance >= 1 && task.importance <= 5
      ? task.importance
      : DEFAULT_IMPORTANCE;

  return hoursLeft - minutes / 60 - IMPORTANCE_WEIGHT_HOURS * importance;
}

/**
 * The k most urgent PENDING tasks, most urgent first, as { task, score }.
 * Completed tasks and tasks with an invalid deadline are skipped.
 * Pass k = Infinity (or omit it) to get the whole queue in priority order.
 *
 * Time O((n + k) log n): n inserts + k extractions. Space O(n) for the heap.
 */
export function getTopPriorityTasks(tasks, k = Infinity, now = new Date()) {
  if (!Array.isArray(tasks)) return [];
  const heap = new MinHeap();
  for (const task of tasks) {
    if (!task || task.completed) continue;
    const score = computePriorityScore(task, now);
    if (!Number.isFinite(score)) continue;
    heap.insert(task, score);
  }
  const limit = Number.isFinite(k) ? Math.max(0, Math.floor(k)) : heap.size;
  const result = [];
  while (result.length < limit && !heap.isEmpty()) {
    const { value, priority } = heap.extractMin();
    result.push({ task: value, score: priority });
  }
  return result;
}