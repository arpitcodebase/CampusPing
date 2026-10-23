const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateDisplayName(name) {
  const value = (name ?? '').trim();
  if (value.length === 0) return 'Please enter your name.';
  if (value.length > 50) return 'Name must be 50 characters or fewer.';
  return null;
}

export function validateEmail(email) {
  const value = (email ?? '').trim();
  if (value.length === 0) return 'Please enter your email.';
  if (!EMAIL_REGEX.test(value)) return 'Please enter a valid email address.';
  return null;
}

export function validatePassword(password) {
  if (!password) return 'Please enter a password.';
  if (password.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must contain at least one letter and one number.';
  }
  return null;
}