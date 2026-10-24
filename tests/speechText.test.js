import { buildBriefing, buildSpokenReminder } from '../src/utils/speechText';

const NOW = new Date(2026, 9, 23, 10, 0, 0, 0); // Friday 23 Oct 2026, 10:00
const task = (deadline, extra = {}) => ({
  title: 'Database',
  type: 'assignment',
  deadline,
  completed: false,
  ...extra,
});

describe('buildSpokenReminder', () => {
  test('tomorrow at a whole hour', () => {
    const t = task(new Date(2026, 9, 24, 10, 0));
    expect(buildSpokenReminder(t, NOW)).toBe('Your assignment, Database, is due tomorrow at 10 AM.');
  });

  test('today with minutes, in the afternoon', () => {
    const t = task(new Date(2026, 9, 23, 15, 30), { type: 'quiz', title: 'Networks' });
    expect(buildSpokenReminder(t, NOW)).toBe('Your quiz, Networks, is due today at 3:30 PM.');
  });

  test('midnight and noon use 12', () => {
    expect(buildSpokenReminder(task(new Date(2026, 9, 23, 0, 5)), new Date(2026, 9, 22, 9, 0)))
      .toBe('Your assignment, Database, is due tomorrow at 12:05 AM.');
    expect(buildSpokenReminder(task(new Date(2026, 9, 23, 12, 0)), NOW))
      .toBe('Your assignment, Database, is due today at 12 PM.');
  });

  test('later this week uses the weekday', () => {
    const t = task(new Date(2026, 9, 26, 9, 0)); // Monday
    expect(buildSpokenReminder(t, NOW)).toBe('Your assignment, Database, is due on Monday at 9 AM.');
  });

  test('far away uses the full date', () => {
    const t = task(new Date(2026, 10, 12, 18, 0)); // Thursday 12 Nov
    expect(buildSpokenReminder(t, NOW))
      .toBe('Your assignment, Database, is due on Thursday, 12 November at 6 PM.');
  });

  test('overdue tasks say so', () => {
    const t = task(new Date(2026, 9, 22, 9, 0));
    expect(buildSpokenReminder(t, NOW))
      .toBe('Your assignment, Database, was due yesterday at 9 AM and is now overdue.');
  });

  test('completed tasks', () => {
    expect(buildSpokenReminder(task(new Date(2026, 9, 24, 10, 0), { completed: true }), NOW))
      .toBe('Your assignment, Database, is already completed.');
  });

  test('missing deadline and missing title are handled', () => {
    expect(buildSpokenReminder(task(null), NOW)).toBe('Your assignment, Database, has no valid deadline.');
    expect(buildSpokenReminder({ deadline: new Date(2026, 9, 24, 10, 0) }, NOW))
      .toBe('Your assignment, untitled, is due tomorrow at 10 AM.');
  });
});

describe('buildBriefing', () => {
    const pending = (title, deadline, extra = {}) => ({
      title,
      type: 'assignment',
      deadline,
      estimatedMinutes: 60,
      importance: 3,
      completed: false,
      ...extra,
    });
  
    test('no tasks', () => {
      expect(buildBriefing([], NOW, 'Arpit Singh')).toBe('Hello Arpit. You have no pending tasks.');
      expect(buildBriefing(null, NOW, 'Arpit')).toBe('Hello Arpit. You have no pending tasks.');
    });
  
    test('only completed tasks counts as none pending', () => {
      const list = [pending('Done', new Date(2026, 9, 24, 10, 0), { completed: true })];
      expect(buildBriefing(list, NOW, 'Arpit')).toBe('Hello Arpit. You have no pending tasks.');
    });
  
    test('one pending task: singular wording and the top priority', () => {
      const list = [pending('Database', new Date(2026, 9, 24, 10, 0))];
      expect(buildBriefing(list, NOW, 'Arpit')).toBe(
        'Hello Arpit. You have 1 pending task. Your top priority is the assignment, Database, due tomorrow at 10 AM.'
      );
    });
  
    test('counts overdue and due-today tasks', () => {
      const list = [
        pending('Late', new Date(2026, 9, 22, 9, 0)),
        pending('Tonight', new Date(2026, 9, 23, 20, 0)),
        pending('Later', new Date(2026, 9, 30, 9, 0)),
      ];
      const text = buildBriefing(list, NOW, 'Arpit');
      expect(text.startsWith('Hello Arpit. You have 3 pending tasks. 1 is overdue. 1 is due today.')).toBe(true);
      expect(text.endsWith('Your top priority is the assignment, Late, which was due yesterday at 9 AM.')).toBe(true);
    });
  
    test('plural wording for several overdue tasks', () => {
      const list = [
        pending('A', new Date(2026, 9, 21, 9, 0)),
        pending('B', new Date(2026, 9, 22, 9, 0)),
      ];
      expect(buildBriefing(list, NOW, 'Arpit').includes('2 are overdue.')).toBe(true);
    });
  
    test('missing name falls back to "there"', () => {
      expect(buildBriefing([], NOW, '')).toBe('Hello there. You have no pending tasks.');
      expect(buildBriefing([], NOW, undefined)).toBe('Hello there. You have no pending tasks.');
    });
  
    test('tasks with invalid deadlines are counted but never chosen as top priority', () => {
      const list = [{ title: 'Broken', type: 'quiz', deadline: null, completed: false }];
      expect(buildBriefing(list, NOW, 'Arpit')).toBe('Hello Arpit. You have 1 pending task.');
    });
  });