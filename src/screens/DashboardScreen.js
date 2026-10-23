import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../context/AuthContext';
import { logoutUser } from '../services/authService';
import PrimaryButton from '../components/PrimaryButton';
import { colors } from '../utils/theme';

export default function DashboardScreen() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    if (!user) return undefined;
    // Live listener: updates as soon as the profile document is created.
    const unsubscribe = onSnapshot(
      doc(db, 'users', user.uid),
      (snapshot) => setProfile(snapshot.exists() ? snapshot.data() : null),
      (error) => setProfileError(error.code)
    );
    return unsubscribe;
  }, [user]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.title}>
          Hello, {profile?.displayName || user?.displayName || 'student'}!
        </Text>
        <Text style={styles.line}>Signed in as: {user?.email}</Text>
        <Text style={styles.line}>
          Profile in Firestore: {profile ? 'found' : profileError ? `error (${profileError})` : 'loading...'}
        </Text>
        <Text style={styles.note}>Placeholder screen. The real dashboard comes later.</Text>
        <PrimaryButton title="Log out" onPress={logoutUser} variant="secondary" />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, padding: 24, justifyContent: 'center' },
  title: { fontSize: 26, fontWeight: '700', color: colors.text, marginBottom: 12 },
  line: { fontSize: 15, color: colors.text, marginBottom: 6 },
  note: { fontSize: 13, color: colors.muted, marginVertical: 16 },
});