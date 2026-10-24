import {
    getReminderStatus,
    getReminderTime,
    reminderId,
    reminderSignature,
    REMINDER_PREFIX,
  } from '../src/utils/reminderUtils';
  
  const MIN = 60 * 1000;
  const NOW = new Date(2026, 9, 23, 10, 0, 0, 0);
  const task = (deadlineOffsetMin, extra = {}) => ({
    id: 't1',
    title: 'Database assignment',
    type: 'assignment',
    deadline: new Date(NOW.getTime() + deadlineOffsetMin * MIN),
    reminderMinutes: 60,
    completed: false,
    ...extra,
  });
  
  describe('reminderId', () => {
    test('is predictable and prefixed', () => {
      expect(reminderId('abc')).toBe('task-abc');
      expect(reminderId('abc').startsWith(REMINDER_PREFIX)).toBe(true);
    });
  });
  
  describe('getReminderTime', () => {
    test('is the deadline minus the lead time', () => {
      const t = task(300, { reminderMinutes: 60 });
      expect(getReminderTime(t)).toBe(NOW.getTime() + 240 * MIN);
    });
  
    test('zero lead time means at the deadline', () => {
      const t = task(300, { reminderMinutes: 0 });
      expect(getReminderTime(t)).toBe(t.deadline.getTime());
    });
  
    test('invalid lead time falls back to the deadline itself', () => {
      expect(getReminderTime(task(300, { reminderMinutes: -5 }))).toBe(NOW.getTime() + 300 * MIN);
      expect(getReminderTime(task(300, { reminderMinutes: undefined }))).toBe(NOW.getTime() + 300 * MIN);
    });
  
    test('invalid deadline gives null', () => {
      expect(getReminderTime({ deadline: null })).toBe(null);
      expect(getReminderTime({ deadline: 'nope' })).toBe(null);
      expect(getReminderTime(null)).toBe(null);
    });
  });
  
  describe('getReminderStatus', () => {
    test('scheduled when the reminder time is in the future', () => {
      const s = getReminderStatus(task(300), NOW);
      expect(s.state).toBe('scheduled');
      expect(s.at.getTime()).toBe(NOW.getTime() + 240 * MIN);
    });
  
    test('passed when the deadline is ahead but the reminder time already went by', () => {
      expect(getReminderStatus(task(30, { reminderMinutes: 60 }), NOW).state).toBe('passed');
    });
  
    test('overdue when the deadline has passed', () => {
      expect(getReminderStatus(task(-10), NOW).state).toBe('overdue');
      expect(getReminderStatus(task(0), NOW).state).toBe('overdue');
    });
  
    test('completed tasks get no reminder', () => {
      expect(getReminderStatus(task(300, { completed: true }), NOW).state).toBe('completed');
    });
  
    test('invalid deadline', () => {
      expect(getReminderStatus({ deadline: null, completed: false }, NOW).state).toBe('invalid');
      expect(getReminderStatus(null, NOW).state).toBe('invalid');
    });
  });
  
  describe('reminderSignature', () => {
    test('changes when the deadline, lead time, title or type changes', () => {
      const base = reminderSignature(task(300));
      expect(reminderSignature(task(300))).toBe(base);
      expect(reminderSignature(task(301))).not.toBe(base);
      expect(reminderSignature(task(300, { reminderMinutes: 30 }))).not.toBe(base);
      expect(reminderSignature(task(300, { title: 'Other' }))).not.toBe(base);
      expect(reminderSignature(task(300, { type: 'quiz' }))).not.toBe(base);
    });
  });