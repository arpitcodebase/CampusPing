import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from './src/context/AuthContext';
import { TasksProvider } from './src/context/TasksContext';
import { NotificationsProvider } from './src/context/NotificationsContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <AuthProvider>
      <TasksProvider>
        <NotificationsProvider>
          <StatusBar style="dark" />
          <AppNavigator />
        </NotificationsProvider>
      </TasksProvider>
    </AuthProvider>
  );
}