import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import AuthLayout from '../components/AuthLayout';
import FormInput from '../components/FormInput';
import PrimaryButton from '../components/PrimaryButton';
import { getAuthErrorMessage, sendPasswordReset } from '../services/authService';
import { validateEmail } from '../utils/validators';
import { colors } from '../utils/theme';

export default function ForgotPasswordScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState(null);
  const [formError, setFormError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    const error = validateEmail(email);
    setEmailError(error);
    setFormError('');
    setMessage('');
    if (error) return;

    setLoading(true);
    try {
      await sendPasswordReset(email);
      // Deliberately generic: we do not reveal whether the email has an account.
      setMessage('If an account exists for that email, a reset link has been sent. Check your inbox and spam folder.');
    } catch (err) {
      setFormError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Reset password" subtitle="We will email you a link to choose a new password.">
      <FormInput
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={emailError}
        keyboardType="email-address"
        autoComplete="email"
        placeholder="you@college.edu"
      />
      {formError ? <Text style={styles.formError}>{formError}</Text> : null}
      {message ? <Text style={styles.message}>{message}</Text> : null}
      <PrimaryButton title="Send reset link" onPress={handleReset} loading={loading} />
      <Pressable style={styles.link} onPress={() => navigation.goBack()}>
        <Text style={styles.linkText}>Back to log in</Text>
      </Pressable>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  formError: { color: colors.danger, fontSize: 14, marginBottom: 12 },
  message: { color: colors.success, fontSize: 14, marginBottom: 12 },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  linkText: { color: colors.primary, fontSize: 15, fontWeight: '600' },
});