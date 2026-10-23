import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    onSnapshot,
    serverTimestamp,
    Timestamp,
    updateDoc,
  } from 'firebase/firestore';
  import { db } from '../config/firebase';
  import { validateTaskInput } from '../utils/validators';
  
  const tasksCollection = (uid) => collection(db, 'users', uid, 'tasks');
  const taskDoc = (uid, taskId) => doc(db, 'users', uid, 'tasks', taskId);
  
  export function getTaskErrorMessage(error) {
    switch (error?.code) {
      case 'permission-denied':
        return 'You do not have permission to do that.';
      case 'unavailable':
        return 'You appear to be offline. Changes will sync when you reconnect.';
      case 'not-found':
        return 'That task no longer exists.';
      default:
        return 'Something went wrong. Please try again.';
    }
  }
  
  // Converts a Firestore document into a plain task object for the app.
  // 'estimate' gives a usable time for fields the server has not confirmed yet.
  function fromSnapshot(docSnap) {
    const d = docSnap.data({ serverTimestamps: 'estimate' });
    return {
      id: docSnap.id,
      title: d.title,
      description: d.description ?? '',
      type: d.type,
      deadline: d.deadline.toDate(),
      estimatedMinutes: d.estimatedMinutes,
      importance: d.importance,
      reminderMinutes: d.reminderMinutes,
      completed: d.completed,
      notificationId: d.notificationId ?? null,
      createdAt: d.createdAt ? d.createdAt.toDate() : null,
      updatedAt: d.updatedAt ? d.updatedAt.toDate() : null,
    };
  }
  
  function assertValid(input) {
    const fieldErrors = validateTaskInput(input);
    if (Object.keys(fieldErrors).length > 0) {
      const error = new Error('Invalid task data');
      error.fieldErrors = fieldErrors;
      throw error;
    }
  }
  
  // Live listener. Calls onData(tasks, { fromCache }) on every change.
  // fromCache is true when the data came from the device (offline/not yet synced).
  export function subscribeToTasks(uid, onData, onError) {
    // No orderBy on purpose: tasks are sorted by our own Merge Sort
    // (see TasksContext), not by the database.
    return onSnapshot(
      tasksCollection(uid),
      (snapshot) => {
        const tasks = snapshot.docs.map(fromSnapshot);
        onData(tasks, { fromCache: snapshot.metadata.fromCache });
      },
      onError
    );
  }
  
  export async function createTask(uid, input) {
    assertValid(input);
    const ref = await addDoc(tasksCollection(uid), {
      title: input.title.trim(),
      description: (input.description ?? '').trim(),
      type: input.type,
      deadline: Timestamp.fromDate(input.deadline),
      estimatedMinutes: input.estimatedMinutes,
      importance: input.importance,
      reminderMinutes: input.reminderMinutes,
      completed: false,
      notificationId: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  }
  
  // Edits the content fields. Completion and notificationId have their own functions.
  export async function updateTask(uid, taskId, input) {
    assertValid(input);
    await updateDoc(taskDoc(uid, taskId), {
      title: input.title.trim(),
      description: (input.description ?? '').trim(),
      type: input.type,
      deadline: Timestamp.fromDate(input.deadline),
      estimatedMinutes: input.estimatedMinutes,
      importance: input.importance,
      reminderMinutes: input.reminderMinutes,
      updatedAt: serverTimestamp(),
    });
  }
  
  export async function setTaskCompleted(uid, taskId, completed) {
    await updateDoc(taskDoc(uid, taskId), {
      completed,
      updatedAt: serverTimestamp(),
    });
  }
  
  // Used by the notification service later.
  export async function setTaskNotificationId(uid, taskId, notificationId) {
    await updateDoc(taskDoc(uid, taskId), {
      notificationId: notificationId ?? null,
      updatedAt: serverTimestamp(),
    });
  }
  
  export async function deleteTask(uid, taskId) {
    await deleteDoc(taskDoc(uid, taskId));
  }