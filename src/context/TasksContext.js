import { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { getTaskErrorMessage, subscribeToTasks } from '../services/taskService';
import { mergeSort } from '../algorithms/mergeSort';
import { toMillis } from '../utils/dateUtils';

const initialState = { tasks: [], loading: true, error: '', fromCache: false };
const TasksContext = createContext(initialState);

export function TasksProvider({ children }) {
  const { user } = useAuth();
  const uid = user?.uid;
  const [state, setState] = useState(initialState);

  useEffect(() => {
    if (!uid) {
      setState({ tasks: [], loading: false, error: '', fromCache: false });
      return undefined;
    }
    setState((s) => ({ ...s, loading: true }));
    const unsubscribe = subscribeToTasks(
      uid,
      (tasks, meta) =>
        setState({
          // Merge Sort by deadline, ascending. Every screen receives this order.
          tasks: mergeSort(tasks, (t) => toMillis(t.deadline)),
          loading: false,
          error: '',
          fromCache: meta.fromCache,
        }),
      (error) =>
        setState((s) => ({ ...s, loading: false, error: getTaskErrorMessage(error) }))
    );
    return unsubscribe;
  }, [uid]);

  return <TasksContext.Provider value={state}>{children}</TasksContext.Provider>;
}

export function useTasks() {
  return useContext(TasksContext);
}