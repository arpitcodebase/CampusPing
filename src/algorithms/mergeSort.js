// src/algorithms/mergeSort.js
// Pure JavaScript: no React, no Firebase. Can be tested on its own.

// Comparison of two numeric keys.
// Missing or invalid keys (undefined, null, NaN, Infinity) always sort LAST,
// so one bad record can never scramble the valid ones.
function compareKeys(a, b) {
    const aBad = typeof a !== 'number' || !Number.isFinite(a);
    const bBad = typeof b !== 'number' || !Number.isFinite(b);
    if (aBad && bBad) return 0;
    if (aBad) return 1;
    if (bBad) return -1;
    return a - b;
  }
  
  // Merges the two sorted halves a[lo..mid) and a[mid..hi) using buf.
  function merge(a, buf, lo, mid, hi) {
    let i = lo;
    let j = mid;
    let k = lo;
    while (i < mid && j < hi) {
      // "<= 0" takes from the LEFT half on ties. This is what makes the sort
      // stable: equal keys keep their original relative order.
      if (compareKeys(a[i].key, a[j].key) <= 0) buf[k++] = a[i++];
      else buf[k++] = a[j++];
    }
    while (i < mid) buf[k++] = a[i++];
    while (j < hi) buf[k++] = a[j++];
    for (let t = lo; t < hi; t++) a[t] = buf[t];
  }
  
  function sortRange(a, buf, lo, hi) {
    if (hi - lo < 2) return; // 0 or 1 element is already sorted
    const mid = (lo + hi) >>> 1;
    sortRange(a, buf, lo, mid);
    sortRange(a, buf, mid, hi);
    merge(a, buf, lo, mid, hi);
  }
  
  /**
   * Merge Sort (top-down, stable). Returns a NEW array, ascending by key.
   * The input array is never modified.
   *
   * @param {Array} items
   * @param {(item) => number} keyFn  extracts a numeric key (default: the item)
   *
   * Time:  O(n log n) in the best, average and worst case.
   * Space: O(n) auxiliary (one shared merge buffer + the key wrappers),
   *        plus O(log n) recursion depth.
   */
  export function mergeSort(items, keyFn = (x) => x) {
    if (!Array.isArray(items)) return [];
    const n = items.length;
    if (n < 2) return items.slice();
  
    // Compute each key once, instead of on every comparison.
    const entries = items.map((item) => ({ item, key: keyFn(item) }));
    const buffer = new Array(n);
    sortRange(entries, buffer, 0, n);
    return entries.map((entry) => entry.item);
  }