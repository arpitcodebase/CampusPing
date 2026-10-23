import { mergeSort } from '../src/algorithms/mergeSort';
import { toMillis } from '../src/utils/dateUtils';

const HOUR = 60 * 60 * 1000;
const NOW = new Date('2026-10-23T10:00:00Z').getTime();
const task = (id, offsetHours) => ({ id, deadline: new Date(NOW + offsetHours * HOUR) });
const byDeadline = (t) => toMillis(t.deadline);
const ids = (list) => list.map((t) => t.id);

describe('mergeSort', () => {
  test('empty input returns an empty array', () => {
    expect(mergeSort([], byDeadline)).toEqual([]);
  });

  test('non-array input returns an empty array', () => {
    expect(mergeSort(null, byDeadline)).toEqual([]);
    expect(mergeSort(undefined, byDeadline)).toEqual([]);
  });

  test('one task is returned unchanged (as a copy)', () => {
    const input = [task('a', 5)];
    const result = mergeSort(input, byDeadline);
    expect(ids(result)).toEqual(['a']);
    expect(result).not.toBe(input);
  });

  test('sorts multiple tasks by deadline ascending', () => {
    const input = [task('c', 30), task('a', 2), task('d', 48), task('b', 10)];
    expect(ids(mergeSort(input, byDeadline))).toEqual(['a', 'b', 'c', 'd']);
  });

  test('already sorted and reverse sorted inputs', () => {
    const sorted = [task('a', 1), task('b', 2), task('c', 3)];
    expect(ids(mergeSort(sorted, byDeadline))).toEqual(['a', 'b', 'c']);
    expect(ids(mergeSort([...sorted].reverse(), byDeadline))).toEqual(['a', 'b', 'c']);
  });

  test('duplicate deadlines keep their original order (stable)', () => {
    const input = [task('first', 5), task('early', 1), task('second', 5), task('third', 5)];
    expect(ids(mergeSort(input, byDeadline))).toEqual(['early', 'first', 'second', 'third']);
  });

  test('overdue (past) deadlines sort before upcoming ones', () => {
    const input = [task('future', 24), task('overdue', -48), task('soon', 2), task('late', -1)];
    expect(ids(mergeSort(input, byDeadline))).toEqual(['overdue', 'late', 'soon', 'future']);
  });

  test('invalid or missing deadlines go last without breaking order', () => {
    const input = [
      { id: 'bad1', deadline: null },
      task('b', 10),
      { id: 'bad2', deadline: 'not a date' },
      task('a', 1),
    ];
    const result = ids(mergeSort(input, byDeadline));
    expect(result.slice(0, 2)).toEqual(['a', 'b']);
    expect(result.slice(2)).toEqual(['bad1', 'bad2']);
  });

  test('does not modify the input array', () => {
    const input = [task('b', 10), task('a', 1)];
    const copy = [...input];
    mergeSort(input, byDeadline);
    expect(input).toEqual(copy);
  });

  test('works on plain numbers with the default key', () => {
    expect(mergeSort([5, 3, 9, 1, 3])).toEqual([1, 3, 3, 5, 9]);
  });

  test('matches Array.sort on 1000 random values', () => {
    const values = Array.from({ length: 1000 }, (_, i) => ((i * 7919) % 1009) - 500);
    expect(mergeSort(values)).toEqual([...values].sort((x, y) => x - y));
  });
});