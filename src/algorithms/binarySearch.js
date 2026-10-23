// src/algorithms/binarySearch.js
// Pure JavaScript: no React, no Firebase.
//
// PRECONDITION: `items` must already be sorted ascending by keyFn
// (CampusPing gets this from mergeSort in TasksContext).
// Items whose key is missing/invalid are treated as +Infinity, which is
// exactly where mergeSort puts them (at the end), so the order stays consistent.

function keyAt(items, index, keyFn) {
    const key = keyFn(items[index]);
    return typeof key === 'number' && Number.isFinite(key) ? key : Infinity;
  }
  
  function isValidTarget(target) {
    return typeof target === 'number' && Number.isFinite(target);
  }
  
  /**
   * Lower bound: the first index whose key is >= target
   * (items.length if there is none).
   * Time O(log n), auxiliary space O(1).
   */
  export function lowerBound(items, target, keyFn = (x) => x) {
    if (!Array.isArray(items)) return 0;
    let lo = 0;
    let hi = items.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (keyAt(items, mid, keyFn) < target) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  
  /**
   * Upper bound: the first index whose key is > target
   * (items.length if there is none).
   * Time O(log n), auxiliary space O(1).
   */
  export function upperBound(items, target, keyFn = (x) => x) {
    if (!Array.isArray(items)) return 0;
    let lo = 0;
    let hi = items.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (keyAt(items, mid, keyFn) <= target) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  
  /**
   * Classic binary search: returns the index of ONE item whose key equals
   * target, or -1 if there is none. (With duplicates, which one you get is
   * not specified. Use findAllByKey to get every match.)
   * Time O(log n), auxiliary space O(1).
   */
  export function binarySearch(items, target, keyFn = (x) => x) {
    if (!Array.isArray(items) || !isValidTarget(target)) return -1;
    let lo = 0;
    let hi = items.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      const key = keyAt(items, mid, keyFn);
      if (key === target) return mid;
      if (key < target) lo = mid + 1;
      else hi = mid - 1;
    }
    return -1;
  }
  
  /**
   * Every item whose key equals target, in their sorted order.
   * Uses lowerBound and upperBound, so all duplicates are returned.
   * Time O(log n + k) where k is the number of matches; extra space O(k).
   */
  export function findAllByKey(items, target, keyFn = (x) => x) {
    if (!Array.isArray(items) || !isValidTarget(target)) return [];
    const start = lowerBound(items, target, keyFn);
    const end = upperBound(items, target, keyFn);
    return items.slice(start, end);
  }
  
  /**
   * Every item with from <= key <= to (both inclusive), in sorted order.
   * Used for "everything due on this day".
   * Time O(log n + k); extra space O(k).
   */
  export function findInRange(items, from, to, keyFn = (x) => x) {
    if (!Array.isArray(items) || !isValidTarget(from) || !isValidTarget(to) || from > to) {
      return [];
    }
    const start = lowerBound(items, from, keyFn);
    const end = upperBound(items, to, keyFn);
    return items.slice(start, end);
  }