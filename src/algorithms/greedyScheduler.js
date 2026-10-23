// src/algorithms/greedyScheduler.js
// Pure JavaScript: no React, no Firebase. Can be tested on its own.
import { mergeSort } from './mergeSort';
import { toMillis } from '../utils/dateUtils';

const MINUTE_MS = 60 * 1000;
const MAX_DAYS = 60;

/**
 * Builds the daily study windows (in the device's local timezone).
 *
 *   startMinutes / endMinutes = minutes after local midnight (e.g. 18:00 = 1080)
 *   days = how many calendar days to plan, starting with today
 *
 * Time already in the past is cut off: a window that has partly passed starts
 * at "now" (rounded up to the next whole minute), and fully passed windows
 * are dropped. Overnight windows (end <= start) are not supported and give [].
 * Windows are returned in chronological order and never overlap.
 *
 * Time O(days).
 */
export function generateWindows({ now = new Date(), startMinutes, endMinutes, days }) {
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  if (
    !Number.isFinite(nowMs) ||
    !Number.isInteger(startMinutes) ||
    !Number.isInteger(endMinutes) ||
    !Number.isInteger(days)
  ) {
    return [];
  }
  if (startMinutes < 0 || endMinutes > 1440 || endMinutes <= startMinutes || days < 1) return [];

  const base = new Date(nowMs);
  const windows = [];
  for (let d = 0; d < Math.min(days, MAX_DAYS); d++) {
    const s = new Date(base.getFullYear(), base.getMonth(), base.getDate() + d,
      Math.floor(startMinutes / 60), startMinutes % 60, 0, 0);
    const e = new Date(base.getFullYear(), base.getMonth(), base.getDate() + d,
      Math.floor(endMinutes / 60), endMinutes % 60, 0, 0);
    let start = s.getTime();
    const end = e.getTime();
    if (end <= nowMs) continue; // this window is already over
    if (start < nowMs) start = Math.ceil(nowMs / MINUTE_MS) * MINUTE_MS;
    if (end > start) windows.push({ start, end });
  }
  return windows;
}

function isValidWindow(w) {
  return w && Number.isFinite(w.start) && Number.isFinite(w.end) && w.end > w.start;
}

/**
 * Greedy study scheduler: Earliest Deadline First (EDF).
 *
 * Strategy
 *   1. Skip completed tasks. Reject tasks with an invalid duration, an invalid
 *      deadline, or a deadline that has already passed.
 *   2. Sort the rest by deadline (earliest first) with our Merge Sort. Ties are
 *      broken by importance (higher first); remaining ties keep input order,
 *      because Merge Sort is stable.
 *   3. Take tasks in that order. For each one, add up the free study time
 *      that lies before its deadline. If it is less than the task needs, the
 *      task is NOT scheduled (and uses no time). Otherwise place it in the
 *      EARLIEST free time, splitting it across sessions if necessary.
 *
 * Guarantees
 *   - No block ever ends after its task's deadline.
 *   - Blocks stay inside the study windows and never overlap.
 *
 * Limitations (it is a heuristic, not an optimal algorithm for every goal)
 *   - If a feasible plan exists for ALL tasks, EDF finds one (it is optimal
 *     for that question). But when some tasks cannot fit, skipping the first
 *     task that does not fit can leave out MORE tasks than necessary. Example:
 *     one long task due first blocks three short tasks that would all fit if
 *     the long one were dropped (see the unit test). Maximising the number of
 *     on-time tasks needs a different algorithm (Moore-Hodgson).
 *   - Importance is only used as a tie-breaker, not to choose which tasks to drop.
 *   - Windows are assumed not to overlap (generateWindows guarantees this).
 *
 * Time  O(n log n + n*w) where n = tasks and w = study windows. w is at most
 *       a few dozen, so this behaves like O(n log n) in practice.
 * Space O(n + w).
 *
 * @param {{tasks: Array, windows: Array<{start:number,end:number}>, now?: Date}} input
 * @returns {{
 *   scheduled: Array<{task, blocks: Array<{start,end}>, minutes, finishAt, slackMinutes}>,
 *   unscheduled: Array<{task, reason, neededMinutes, availableMinutes}>,
 *   timeline: Array<{task, start, end, part, parts}>,
 *   scheduledMinutes: number
 * }}
 */
export function buildSchedule({ tasks, windows, now = new Date() }) {
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  const taskList = Array.isArray(tasks) ? tasks : [];
  const unscheduled = [];
  const candidates = [];

  // Step 1: validation
  for (const task of taskList) {
    if (!task || task.completed) continue;
    const minutes = task.estimatedMinutes;
    if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
      unscheduled.push({ task, reason: 'invalid-duration', neededMinutes: 0, availableMinutes: 0 });
      continue;
    }
    const deadline = toMillis(task.deadline);
    if (!Number.isFinite(deadline)) {
      unscheduled.push({ task, reason: 'invalid-deadline', neededMinutes: minutes, availableMinutes: 0 });
      continue;
    }
    if (deadline <= nowMs) {
      unscheduled.push({ task, reason: 'overdue', neededMinutes: minutes, availableMinutes: 0 });
      continue;
    }
    candidates.push(task);
  }

  // Step 2: Earliest Deadline First, ties by importance (stable sort twice).
  const byImportance = mergeSort(candidates, (t) =>
    -(Number.isFinite(t.importance) ? t.importance : 0)
  );
  const edfOrder = mergeSort(byImportance, (t) => toMillis(t.deadline));

  // Free time, as a list of windows each with a "cursor" = start of its free part.
  const free = mergeSort(
    (Array.isArray(windows) ? windows : []).filter(isValidWindow),
    (w) => w.start
  ).map((w) => ({ start: w.start, end: w.end, cursor: w.start }));

  // Step 3: place tasks greedily.
  const scheduled = [];
  let first = 0; // index of the first window that still has free time

  for (const task of edfOrder) {
    const deadline = toMillis(task.deadline);
    const need = task.estimatedMinutes * MINUTE_MS;

    let available = 0;
    for (let i = first; i < free.length && free[i].start < deadline; i++) {
      const limit = Math.min(free[i].end, deadline);
      if (limit > free[i].cursor) available += limit - free[i].cursor;
    }

    if (available < need) {
      unscheduled.push({
        task,
        reason: 'not-enough-time',
        neededMinutes: task.estimatedMinutes,
        availableMinutes: Math.floor(available / MINUTE_MS),
      });
      continue; // a task that does not fit uses up no time
    }

    let remaining = need;
    const blocks = [];
    for (let i = first; i < free.length && remaining > 0; i++) {
      if (free[i].start >= deadline) break;
      const limit = Math.min(free[i].end, deadline);
      if (free[i].cursor >= limit) continue;
      const take = Math.min(remaining, limit - free[i].cursor);
      blocks.push({ start: free[i].cursor, end: free[i].cursor + take });
      free[i].cursor += take;
      remaining -= take;
    }
    while (first < free.length && free[first].cursor >= free[first].end) first += 1;

    const finishAt = blocks[blocks.length - 1].end;
    scheduled.push({
      task,
      blocks,
      minutes: task.estimatedMinutes,
      finishAt,
      slackMinutes: Math.floor((deadline - finishAt) / MINUTE_MS),
    });
  }

  // Flat, chronological list of every study block (for display).
  const flat = [];
  for (const item of scheduled) {
    item.blocks.forEach((b, i) =>
      flat.push({ task: item.task, start: b.start, end: b.end, part: i + 1, parts: item.blocks.length })
    );
  }
  const timeline = mergeSort(flat, (e) => e.start);

  return {
    scheduled,
    unscheduled: mergeSort(unscheduled, (u) => toMillis(u.task.deadline)),
    timeline,
    scheduledMinutes: scheduled.reduce((sum, s) => sum + s.minutes, 0),
  };
}