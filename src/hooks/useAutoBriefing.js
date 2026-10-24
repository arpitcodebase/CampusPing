import { useCallback, useEffect, useState } from 'react';
import * as Speech from 'expo-speech';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TasksContext';
import { buildBriefing } from '../utils/speechText';

// Remembers who we already spoke to, so the summary plays once per login and
// not on every re-render.
let briefedUid = null;

export function useAutoBriefing() {
  const { user } = useAuth();
  const { tasks, loading, error, fromCache } = useTasks();
  const [enabled, setEnabledState] = useState(true); // default: On
  const [prefLoaded, setPrefLoaded] = useState(false);
  const storageKey = `campusping:autoSpeak:${user?.uid}`;

  // Load the saved On/Off preference.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(storageKey);
        if (active && raw === 'off') setEnabledState(false);
      } catch (err) {
        console.warn('Could not load auto-speak setting', err);
      } finally {
        if (active) setPrefLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [storageKey]);

  const setEnabled = useCallback(
    (value) => {
      setEnabledState(value);
      if (!value) Speech.stop();
      AsyncStorage.setItem(storageKey, value ? 'on' : 'off').catch((err) =>
        console.warn('Could not save auto-speak setting', err)
      );
    },
    [storageKey]
  );

  // "Speak summary" button.
  const speakNow = useCallback(() => {
    Speech.stop();
    Speech.speak(buildBriefing(tasks, new Date(), user?.displayName));
  }, [tasks, user]);

  // Speak automatically, once, after the tasks have loaded.
  useEffect(() => {
    if (!user || !prefLoaded || !enabled || loading || error) return;
    // An empty result from the local cache may just mean "not loaded yet".
    if (fromCache && tasks.length === 0) return;
    if (briefedUid === user.uid) return;
    briefedUid = user.uid;
    Speech.speak(buildBriefing(tasks, new Date(), user.displayName));
  }, [user, prefLoaded, enabled, loading, error, fromCache, tasks]);

  // When the Dashboard goes away (logout), stop talking and reset.
  useEffect(() => {
    return () => {
      briefedUid = null;
      Speech.stop();
    };
  }, []);

  return { enabled, setEnabled, speakNow };
}