import { mergeSort } from '../src/algorithms/mergeSort';
import {
  binarySearch,
  findAllByKey,
  findInRange,
  lowerBound,
  upperBound,
} from '../src/algorithms/binarySearch';
import { toMillis } from '../src/utils/dateUtils';

const HOUR = 60 * 60 * 1000;
const NOW = new Date('2026-10-23T10:00:00Z').getTime();
const task = (id, offsetHours) => ({ id, deadline: new Date(NOW + offsetHours * HOUR) });
const byDeadline = (t) => toMillis(t.deadline);
const at = (offsetHours) => NOW + offsetHours * HOUR;
const ids = (list) => list.map((t) => t.id);
const sortedTasks = (list) => mergeSort(list, byDeadline);

describe('binarySearch', () => {
  test('empty input: nothing found', () => {
    expect(binarySearch([], at(1), byDeadline)).toBe(-1);
    expect(findAllByKey([], at(1), byDeadline)).toEqual([]);
    expect(findInRange([], at(0), at(5), byDeadline)).toEqual([]);
  });

  test('non-array input is handled safely', () => {
    expect(binarySearch(null, at(1), byDeadline)).toBe(-1);
    expect(findAllByKey(undefined, at(1), byDeadline)).toEqual([]);
  });

  test('one task: found and not found', () => {
    const list = sortedTasks([task('a', 5)]);
    expect(binarySearch(list, at(5), byDeadline)).toBe(0);
    expect(binarySearch(list, at(6), byDeadline)).toBe(-1);
    expect(ids(findAllByKey(list, at(5), byDeadline))).toEqual(['a']);
    expect(findAllByKey(list, at(4), byDeadline)).toEqual([]);
  });

  test('multiple tasks: finds first, middle and last', () => {
    const list = sortedTasks([task('d', 40), task('a', 1), task('c', 20), task('b', 10), task('e', 90)]);
    expect(list[binarySearch(list, at(1), byDeadline)].id).toBe('a');
    expect(list[binarySearch(list, at(20), byDeadline)].id).toBe('c');
    expect(list[binarySearch(list, at(90), byDeadline)].id).toBe('e');
  });

  test('deadline that is not present returns -1', () => {
    const list = sortedTasks([task('a', 1), task('b', 10), task('c', 20)]);
    expect(binarySearch(list, at(5), byDeadline)).toBe(-1);
    expect(binarySearch(list, at(-100), byDeadline)).toBe(-1);
    expect(binarySearch(list, at(999), byDeadline)).toBe(-1);
  });

  test('duplicate deadlines: findAllByKey returns every match in order', () => {
    const list = sortedTasks([
      task('x1', 5), task('early', 1), task('x2', 5), task('late', 50), task('x3', 5),
    ]);
    expect(ids(findAllByKey(list, at(5), byDeadline))).toEqual(['x1', 'x2', 'x3']);
  });

  test('duplicates at the very start and very end', () => {
    const list = sortedTasks([task('s1', 1), task('s2', 1), task('m', 10), task('e1', 99), task('e2', 99)]);
    expect(ids(findAllByKey(list, at(1), byDeadline))).toEqual(['s1', 's2']);
    expect(ids(findAllByKey(list, at(99), byDeadline))).toEqual(['e1', 'e2']);
  });

  test('overdue (past) deadlines can be searched', () => {
    const list = sortedTasks([task('past', -48), task('future', 24), task('past2', -48)]);
    expect(ids(findAllByKey(list, at(-48), byDeadline))).toEqual(['past', 'past2']);
  });

  test('tasks with invalid deadlines are never matched and do not break the search', () => {
    const list = sortedTasks([
      { id: 'bad1', deadline: null },
      task('a', 1),
      { id: 'bad2', deadline: 'nope' },
      task('b', 10),
    ]);
    expect(ids(findAllByKey(list, at(10), byDeadline))).toEqual(['b']);
    expect(binarySearch(list, at(1), byDeadline)).toBe(0);
    expect(findAllByKey(list, at(5), byDeadline)).toEqual([]);
  });

  test('invalid target returns nothing', () => {
    const list = sortedTasks([task('a', 1)]);
    expect(binarySearch(list, NaN, byDeadline)).toBe(-1);
    expect(binarySearch(list, undefined, byDeadline)).toBe(-1);
    expect(findAllByKey(list, null, byDeadline)).toEqual([]);
  });

  test('lowerBound and upperBound', () => {
    const nums = [1, 3, 3, 3, 7];
    expect(lowerBound(nums, 3)).toBe(1);
    expect(upperBound(nums, 3)).toBe(4);
    expect(lowerBound(nums, 0)).toBe(0);
    expect(upperBound(nums, 100)).toBe(5);
    expect(lowerBound(nums, 5)).toBe(4);
  });

  test('findInRange returns an inclusive range ("everything due on a day")', () => {
    const list = sortedTasks([task('a', 1), task('b', 5), task('c', 5), task('d', 12), task('e', 30)]);
    expect(ids(findInRange(list, at(5), at(12), byDeadline))).toEqual(['b', 'c', 'd']);
    expect(findInRange(list, at(6), at(11), byDeadline)).toEqual([]);
    expect(findInRange(list, at(12), at(5), byDeadline)).toEqual([]);
  });

  test('agrees with a plain linear filter on many random targets', () => {
    const raw = Array.from({ length: 300 }, (_, i) => task('t' + i, ((i * 37) % 53) - 20));
    const list = sortedTasks(raw);
    for (let h = -25; h <= 35; h++) {
      const expected = list.filter((t) => byDeadline(t) === at(h));
      expect(ids(findAllByKey(list, at(h), byDeadline))).toEqual(ids(expected));
      expect(binarySearch(list, at(h), byDeadline) !== -1).toBe(expected.length > 0);
    }
  });
});