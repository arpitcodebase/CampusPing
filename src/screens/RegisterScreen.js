import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import AuthLayout from '../components/AuthLayout';
import FormInput from '../components/FormInput';
import PrimaryButton from '../components/PrimaryButton';
import { getAuthErrorMessage, registerUser } from '../services/authService';
import { validateDisplayName, validateEmail, validatePassword } from '../utils/validators';
import { colors } from '../utils/theme';

export default function RegisterScreen({ navigation }) {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    const newErrors = {
      displayName: validateDisplayName(displayName),
      email: validateEmail(email),
      password: validatePassword(password),
      confirm: password === confirm ? null : 'Passwords do not match.',
    };
    setErrors(newErrors);
    setFormError('');
    if (Object.values(newErrors).some(Boolean)) return;

    setLoading(true);
    try {
      await registerUser({ displayName, email, password });
    } catch (error) {
      setFormError(getAuthErrorMessage(error));
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Create account" subtitle="Track assignments and quizzes in one place.">
      <FormInput
        label="Name"
        value={displayName}
        onChangeText={setDisplayName}
        error={errors.displayName}
        autoCapitalize="words"
        autoComplete="name"
        placeholder="Your name"
      />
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
        placeholder="At least 8 characters, letters and numbers"
      />
      <FormInput
        label="Confirm password"
        value={confirm}
        onChangeText={setConfirm}
        error={errors.confirm}
        secureTextEntry
        placeholder="Repeat your password"
      />
      {formError ? <Text style={styles.formError}>{formError}</Text> : null}
      <PrimaryButton title="Create account" onPress={handleRegister} loading={loading} />
      <Pressable style={styles.link} onPress={() => navigation.goBack()}>
        <Text style={styles.linkText}>Already have an account? Log in</Text>
      </Pressable>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  formError: { color: colors.danger, fontSize: 14, marginBottom: 12 },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  linkText: { color: colors.primary, fontSize: 15, fontWeight: '600' },
});