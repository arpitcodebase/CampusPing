import { MinHeap } from '../src/algorithms/MinHeap';

const drain = (heap) => {
  const out = [];
  while (!heap.isEmpty()) out.push(heap.extractMin());
  return out;
};

describe('MinHeap', () => {
  test('empty heap: peek and extractMin return null', () => {
    const heap = new MinHeap();
    expect(heap.size).toBe(0);
    expect(heap.isEmpty()).toBe(true);
    expect(heap.peek()).toBe(null);
    expect(heap.extractMin()).toBe(null);
  });

  test('one item', () => {
    const heap = new MinHeap();
    heap.insert('a', 5);
    expect(heap.size).toBe(1);
    expect(heap.peek()).toEqual({ value: 'a', priority: 5 });
    expect(heap.size).toBe(1); // peek does not remove
    expect(heap.extractMin()).toEqual({ value: 'a', priority: 5 });
    expect(heap.isEmpty()).toBe(true);
  });

  test('extracts in ascending priority order', () => {
    const heap = new MinHeap();
    [['d', 40], ['a', 1], ['c', 20], ['b', 10], ['e', 90]].forEach(([v, p]) => heap.insert(v, p));
    expect(heap.peek().value).toBe('a');
    expect(drain(heap).map((e) => e.value)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  test('negative priorities (overdue / very urgent) come out first', () => {
    const heap = new MinHeap();
    heap.insert('later', 10);
    heap.insert('overdue', -30);
    heap.insert('now', 0);
    expect(drain(heap).map((e) => e.value)).toEqual(['overdue', 'now', 'later']);
  });

  test('equal priorities come out in insertion order', () => {
    const heap = new MinHeap();
    heap.insert('first', 5);
    heap.insert('second', 5);
    heap.insert('urgent', 1);
    heap.insert('third', 5);
    expect(drain(heap).map((e) => e.value)).toEqual(['urgent', 'first', 'second', 'third']);
  });

  test('inserting after extracting keeps the heap correct', () => {
    const heap = new MinHeap();
    heap.insert('b', 2);
    heap.insert('d', 4);
    heap.insert('a', 1);
    expect(heap.extractMin().value).toBe('a');
    heap.insert('c', 3);
    heap.insert('z', 0);
    expect(drain(heap).map((e) => e.value)).toEqual(['z', 'b', 'c', 'd']);
  });

  test('invalid priorities (NaN, undefined) are treated as least urgent', () => {
    const heap = new MinHeap();
    heap.insert('bad1', NaN);
    heap.insert('ok', 100);
    heap.insert('bad2', undefined);
    expect(drain(heap).map((e) => e.value)).toEqual(['ok', 'bad1', 'bad2']);
  });

  test('1000 random priorities come out sorted (matches Array.sort)', () => {
    const heap = new MinHeap();
    const values = Array.from({ length: 1000 }, (_, i) => ((i * 7919) % 1009) - 500);
    values.forEach((p, i) => heap.insert(i, p));
    const out = drain(heap).map((e) => e.priority);
    expect(out).toEqual([...values].sort((x, y) => x - y));
  });
});