// src/algorithms/MinHeap.js
// A binary min-heap stored in a plain array. Pure JavaScript, no React/Firebase.
//
// Array layout: the children of index i are at 2i+1 and 2i+2, and the parent
// of index i is floor((i-1)/2). The heap property: every parent has a
// priority <= its children, so the smallest priority is always at index 0.
//
// LOWER priority number = MORE urgent.
// Ties are broken by insertion order (first in, first out), so results are
// deterministic.
// A priority that is not a finite number (NaN, undefined, ...) is stored as
// Infinity, i.e. least urgent, instead of breaking the heap.

export class MinHeap {
    constructor() {
      this._data = [];
      this._counter = 0; // insertion order, used only for tie-breaking
    }
  
    get size() {
      return this._data.length;
    }
  
    isEmpty() {
      return this._data.length === 0;
    }
  
    // true if entry at index i must come out before the entry at index j
    _before(i, j) {
      const a = this._data[i];
      const b = this._data[j];
      if (a.priority !== b.priority) return a.priority < b.priority;
      return a.order < b.order;
    }
  
    _swap(i, j) {
      const tmp = this._data[i];
      this._data[i] = this._data[j];
      this._data[j] = tmp;
    }
  
    _siftUp(index) {
      let i = index;
      while (i > 0) {
        const parent = (i - 1) >> 1;
        if (!this._before(i, parent)) break;
        this._swap(i, parent);
        i = parent;
      }
    }
  
    _siftDown(index) {
      const n = this._data.length;
      let i = index;
      for (;;) {
        const left = 2 * i + 1;
        const right = 2 * i + 2;
        let smallest = i;
        if (left < n && this._before(left, smallest)) smallest = left;
        if (right < n && this._before(right, smallest)) smallest = right;
        if (smallest === i) break;
        this._swap(i, smallest);
        i = smallest;
      }
    }
  
    /** Adds a value. Time O(log n), auxiliary space O(1). */
    insert(value, priority) {
      const p = typeof priority === 'number' && !Number.isNaN(priority) ? priority : Infinity;
      this._data.push({ value, priority: p, order: this._counter++ });
      this._siftUp(this._data.length - 1);
    }
  
    /** The most urgent entry without removing it, or null. Time O(1). */
    peek() {
      if (this._data.length === 0) return null;
      const { value, priority } = this._data[0];
      return { value, priority };
    }
  
    /** Removes and returns the most urgent entry, or null. Time O(log n). */
    extractMin() {
      const n = this._data.length;
      if (n === 0) return null;
      const top = this._data[0];
      const last = this._data.pop();
      if (n > 1) {
        this._data[0] = last;
        this._siftDown(0);
      }
      return { value: top.value, priority: top.priority };
    }
  }