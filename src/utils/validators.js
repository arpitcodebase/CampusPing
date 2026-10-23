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


export const TASK_TYPES = ['assignment', 'quiz'];

// Returns an object of field errors. An empty object means valid.
export function validateTaskInput(input) {
  const errors = {};
  const title = (input.title ?? '').trim();

  if (title.length === 0) errors.title = 'Please enter a title.';
  else if (title.length > 100) errors.title = 'Title must be 100 characters or fewer.';

  if ((input.description ?? '').length > 1000) {
    errors.description = 'Description must be 1000 characters or fewer.';
  }

  if (!TASK_TYPES.includes(input.type)) errors.type = 'Choose Assignment or Quiz.';

  const deadline = input.deadline;
  if (!(deadline instanceof Date) || Number.isNaN(deadline.getTime())) {
    errors.deadline = 'Please choose a valid deadline date and time.';
  }

  const minutes = input.estimatedMinutes;
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
    errors.estimatedMinutes = 'Estimated time must be a whole number from 1 to 1440 minutes.';
  }

  const importance = input.importance;
  if (!Number.isInteger(importance) || importance < 1 || importance > 5) {
    errors.importance = 'Importance must be a whole number from 1 to 5.';
  }

  const reminder = input.reminderMinutes;
  if (!Number.isInteger(reminder) || reminder < 0 || reminder > 10080) {
    errors.reminderMinutes = 'Reminder must be 0 to 10080 minutes (7 days) before the deadline.';
  }

  return errors;
}