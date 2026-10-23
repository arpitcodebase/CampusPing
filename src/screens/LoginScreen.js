import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import AuthLayout from '../components/AuthLayout';
import FormInput from '../components/FormInput';
import PrimaryButton from '../components/PrimaryButton';
import { getAuthErrorMessage, loginUser } from '../services/authService';
import { validateEmail } from '../utils/validators';
import { colors } from '../utils/theme';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    const newErrors = {
      email: validateEmail(email),
      password: password ? null : 'Please enter your password.',
    };
    setErrors(newErrors);
    setFormError('');
    if (newErrors.email || newErrors.password) return;

    setLoading(true);
    try {
      await loginUser({ email, password });
      // On success, AuthContext updates and the navigator switches screens.
    } catch (error) {
      setFormError(getAuthErrorMessage(error));
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to manage your deadlines.">
      <FormInput
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        keyboardType="email-address"
        autoComplete="email"
        placeholder="you@college.edu"
      />
      <FormInput
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secureTextEntry
        autoComplete="password"
        placeholder="Your password"
      />
      {formError ? <Text style={styles.formError}>{formError}</Text> : null}
      <PrimaryButton title="Log in" onPress={handleLogin} loading={loading} />
      <Pressable style={styles.link} onPress={() => navigation.navigate('ForgotPassword')}>
        <Text style={styles.linkText}>Forgot password?</Text>
      </Pressable>
      <Pressable style={styles.link} onPress={() => navigation.navigate('Register')}>
        <Text style={styles.linkText}>New here? Create an account</Text>
      </Pressable>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  formError: { color: colors.danger, fontSize: 14, marginBottom: 12 },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  linkText: { color: colors.primary, fontSize: 15, fontWeight: '600' },
});