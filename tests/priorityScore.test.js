import {
    computePriorityScore,
    getTopPriorityTasks,
    DEFAULT_MINUTES,
    DEFAULT_IMPORTANCE,
  } from '../src/algorithms/priorityScore';
  
  const HOUR = 60 * 60 * 1000;
  const NOW = new Date('2026-10-23T10:00:00Z');
  const task = (id, hoursFromNow, extra = {}) => ({
    id,
    deadline: new Date(NOW.getTime() + hoursFromNow * HOUR),
    estimatedMinutes: 60,
    importance: 3,
    completed: false,
    ...extra,
  });
  const ids = (list) => list.map((r) => r.task.id);
  
  describe('computePriorityScore', () => {
    test('matches the documented formula', () => {
      // 24h left, 2h of work, importance 5 -> 24 - 2 - 6*5 = -8
      expect(computePriorityScore(task('a', 24, { estimatedMinutes: 120, importance: 5 }), NOW)).toBe(-8);
    });
  
    test('earlier deadline scores lower (more urgent)', () => {
      expect(computePriorityScore(task('a', 5), NOW) < computePriorityScore(task('b', 50), NOW)).toBe(true);
    });
  
    test('higher importance scores lower', () => {
      const low = computePriorityScore(task('a', 24, { importance: 1 }), NOW);
      const high = computePriorityScore(task('b', 24, { importance: 5 }), NOW);
      expect(high < low).toBe(true);
    });
  
    test('longer work scores lower (less slack)', () => {
      const short = computePriorityScore(task('a', 24, { estimatedMinutes: 30 }), NOW);
      const long = computePriorityScore(task('b', 24, { estimatedMinutes: 300 }), NOW);
      expect(long < short).toBe(true);
    });
  
    test('overdue tasks have negative hoursLeft and score very low', () => {
      expect(computePriorityScore(task('o', -10), NOW) < computePriorityScore(task('n', 1), NOW)).toBe(true);
    });
  
    test('missing or invalid duration/importance fall back to defaults', () => {
      const base = computePriorityScore(
        task('a', 24, { estimatedMinutes: DEFAULT_MINUTES, importance: DEFAULT_IMPORTANCE }), NOW);
      expect(computePriorityScore(task('b', 24, { estimatedMinutes: undefined, importance: null }), NOW)).toBe(base);
      expect(computePriorityScore(task('c', 24, { estimatedMinutes: -5, importance: 99 }), NOW)).toBe(base);
      expect(computePriorityScore(task('d', 24, { estimatedMinutes: NaN }), NOW)).toBe(base);
    });
  
    test('missing or invalid deadline gives Infinity', () => {
      expect(computePriorityScore({ id: 'x', deadline: null }, NOW)).toBe(Infinity);
      expect(computePriorityScore({ id: 'x', deadline: 'nope' }, NOW)).toBe(Infinity);
      expect(computePriorityScore(null, NOW)).toBe(Infinity);
    });
  });
  
  describe('getTopPriorityTasks', () => {
    test('empty and non-array input', () => {
      expect(getTopPriorityTasks([], 3, NOW)).toEqual([]);
      expect(getTopPriorityTasks(null, 3, NOW)).toEqual([]);
    });
  
    test('one task', () => {
      expect(ids(getTopPriorityTasks([task('a', 5)], 3, NOW))).toEqual(['a']);
    });
  
    test('returns the most urgent first and respects k', () => {
      const list = [task('far', 200), task('soon', 3), task('mid', 30), task('later', 90)];
      expect(ids(getTopPriorityTasks(list, 2, NOW))).toEqual(['soon', 'mid']);
      expect(ids(getTopPriorityTasks(list, 10, NOW))).toEqual(['soon', 'mid', 'later', 'far']);
      expect(getTopPriorityTasks(list, 0, NOW)).toEqual([]);
    });
  
    test('omitted k returns the whole queue in priority order', () => {
      const list = [task('b', 30), task('a', 3), task('c', 90)];
      expect(ids(getTopPriorityTasks(list, undefined, NOW))).toEqual(['a', 'b', 'c']);
    });
  
    test('overdue tasks come first', () => {
      const list = [task('future', 2), task('overdue', -20), task('later', 40)];
      expect(ids(getTopPriorityTasks(list, 3, NOW))[0]).toBe('overdue');
    });
  
    test('importance can outrank a slightly earlier deadline', () => {
      // trivial task due in 6h:   6 - 1 - 6*1  = -1
      // important task due in 29h: 29 - 1 - 6*5 = -2  -> the important one wins
      const trivial = task('trivial', 6, { importance: 1 });
      const important = task('important', 29, { importance: 5 });
      expect(ids(getTopPriorityTasks([trivial, important], 2, NOW))).toEqual(['important', 'trivial']);
    });
  
    test('completed tasks and tasks with invalid deadlines are skipped', () => {
      const list = [
        task('done', 1, { completed: true }),
        { id: 'nodeadline', deadline: null, importance: 5, estimatedMinutes: 10, completed: false },
        task('ok', 10),
      ];
      expect(ids(getTopPriorityTasks(list, 5, NOW))).toEqual(['ok']);
    });
  
    test('equal scores keep their original order', () => {
      const list = [task('first', 10), task('second', 10), task('third', 10)];
      expect(ids(getTopPriorityTasks(list, 3, NOW))).toEqual(['first', 'second', 'third']);
    });
  
    test('includes the score and does not modify the input', () => {
      const list = [task('b', 30), task('a', 3)];
      const copy = [...list];
      const result = getTopPriorityTasks(list, 2, NOW);
      expect(result[0].score).toBe(computePriorityScore(list[1], NOW));
      expect(list).toEqual(copy);
    });
  });