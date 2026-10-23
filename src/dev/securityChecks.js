import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDocs,
    serverTimestamp,
    setDoc,
    Timestamp,
    updateDoc,
  } from 'firebase/firestore';
  import { db } from '../config/firebase';
  
  const validTask = () => ({
    title: 'Rules test',
    description: '',
    type: 'quiz',
    deadline: Timestamp.fromDate(new Date(Date.now() + 86400000)),
    estimatedMinutes: 30,
    importance: 3,
    reminderMinutes: 15,
    completed: false,
    notificationId: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  
  // Every attack below SHOULD be rejected with 'permission-denied'.
  async function expectDenied(label, action) {
    try {
      const result = await action();
      return `FAIL: ${label}: the write/read was ALLOWED!`;
    } catch (error) {
      return error.code === 'permission-denied'
        ? `PASS: ${label}: denied`
        : `UNEXPECTED: ${label}: ${error.code}`;
    }
  }
  
  export async function runSecurityChecks(uid, existingTask) {
    const mine = collection(db, 'users', uid, 'tasks');
    const results = [];
  
    results.push(await expectDenied('importance 99 (out of range)', () =>
      addDoc(mine, { ...validTask(), importance: 99 })));
  
    results.push(await expectDenied('extra field isAdmin', () =>
      addDoc(mine, { ...validTask(), isAdmin: true })));
  
    results.push(await expectDenied('missing title', () => {
      const data = validTask();
      delete data.title;
      return addDoc(mine, data);
    }));
  
    results.push(await expectDenied('fake createdAt (year 2000)', () =>
      addDoc(mine, { ...validTask(), createdAt: Timestamp.fromDate(new Date(2000, 0, 1)) })));
  
    results.push(await expectDenied('write into ANOTHER user\'s path', () =>
      addDoc(collection(db, 'users', 'not-my-uid', 'tasks'), validTask())));
  
    results.push(await expectDenied('read ANOTHER user\'s tasks', () =>
      getDocs(collection(db, 'users', 'not-my-uid', 'tasks'))));
  
    results.push(await expectDenied('self-grant isAdmin on profile', () =>
      setDoc(doc(db, 'users', uid), { isAdmin: true }, { merge: true })));
  
    if (existingTask) {
      const ref = doc(db, 'users', uid, 'tasks', existingTask.id);
      results.push(await expectDenied('update importance to 99', () =>
        updateDoc(ref, { importance: 99, updatedAt: serverTimestamp() })));
      results.push(await expectDenied('rewrite createdAt on update', () =>
        updateDoc(ref, { createdAt: Timestamp.fromDate(new Date(2000, 0, 1)), updatedAt: serverTimestamp() })));
    } else {
      results.push('SKIPPED: update checks (add a sample task first)');
    }
  
    return results;
  }