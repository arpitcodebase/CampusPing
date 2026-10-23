// App.js (temporary Firebase connection test)
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './src/config/firebase';

export default function App() {
  const [results, setResults] = useState([]);

  useEffect(() => {
    const run = async () => {
      const lines = [];
      lines.push(`Project: ${process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID}`);
      lines.push(
        `Auth initialized: ${auth ? 'yes' : 'no'} (current user: ${
          auth.currentUser ? auth.currentUser.email : 'none'
        })`
      );
      setResults([...lines]);

      try {
        await getDoc(doc(db, 'connectionTest', 'ping'));
        lines.push('Firestore: read SUCCEEDED. WARNING: your rules may be open!');
      } catch (error) {
        if (error.code === 'permission-denied') {
          lines.push('Firestore: reached server, access DENIED by rules. This is the expected, correct result.');
        } else {
          lines.push(`Firestore: unexpected result -> ${error.code}: ${error.message}`);
        }
      }
      setResults([...lines]);
    };
    run();
  }, []);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>CampusPing</Text>
      <Text style={styles.subtitle}>Firebase connection test</Text>
      {results.map((line, i) => (
        <View key={i} style={styles.card}>
          <Text style={styles.line}>{line}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 24, paddingTop: 80, backgroundColor: '#fff' },
  title: { fontSize: 28, fontWeight: '700' },
  subtitle: { fontSize: 16, color: '#555', marginBottom: 20 },
  card: { backgroundColor: '#f2f4f8', borderRadius: 8, padding: 12, marginBottom: 10 },
  line: { fontSize: 15 },
});