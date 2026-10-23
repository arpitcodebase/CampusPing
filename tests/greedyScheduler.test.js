import { buildSchedule, generateWindows } from '../src/algorithms/greedyScheduler';

const MIN = 60 * 1000;
const T0 = new Date(2026, 9, 23, 9, 0, 0, 0).getTime(); // 23 Oct 2026, 09:00 local
const NOW = new Date(T0);
const at = (minutes) => T0 + minutes * MIN;
const win = (startMin, endMin) => ({ start: at(startMin), end: at(endMin) });
const task = (id, durationMin, deadlineMin, extra = {}) => ({
  id,
  title: id,
  estimatedMinutes: durationMin,
  deadline: new Date(at(deadlineMin)),
  importance: 3,
  completed: false,
  ...extra,
});
const run = (tasks, windows) => buildSchedule({ tasks, windows, now: NOW });
const ids = (list) => list.map((s) => s.task.id);
const mins = (ms) => ms / MIN;          // a duration in ms -> minutes
const rel = (ms) => (ms - T0) / MIN;    // an absolute time -> minutes after 09:00

describe('generateWindows', () => {
  test('one window per day, using local clock times', () => {
    const now = new Date(2026, 9, 23, 8, 0);
    const ws = generateWindows({ now, startMinutes: 18 * 60, endMinutes: 21 * 60, days: 3 });
    expect(ws.length).toBe(3);
    ws.forEach((w) => {
      expect(new Date(w.start).getHours()).toBe(18);
      expect(new Date(w.end).getHours()).toBe(21);
    });
    expect(new Date(ws[1].start).getDate()).toBe(24);
  });

  test('a window that has partly passed starts at now', () => {
    const now = new Date(2026, 9, 23, 19, 30);
    const ws = generateWindows({ now, startMinutes: 18 * 60, endMinutes: 21 * 60, days: 1 });
    expect(ws.length).toBe(1);
    expect(ws[0].start).toBe(now.getTime());
    expect(new Date(ws[0].end).getHours()).toBe(21);
  });

  test('a window that is already over is dropped', () => {
    const now = new Date(2026, 9, 23, 22, 0);
    const ws = generateWindows({ now, startMinutes: 18 * 60, endMinutes: 21 * 60, days: 2 });
    expect(ws.length).toBe(1);
    expect(new Date(ws[0].start).getDate()).toBe(24);
  });

  test('invalid settings give no windows', () => {
    const now = new Date(2026, 9, 23, 8, 0);
    expect(generateWindows({ now, startMinutes: 600, endMinutes: 600, days: 3 })).toEqual([]);
    expect(generateWindows({ now, startMinutes: 700, endMinutes: 600, days: 3 })).toEqual([]);
    expect(generateWindows({ now, startMinutes: 600, endMinutes: 700, days: 0 })).toEqual([]);
    expect(generateWindows({ now, startMinutes: NaN, endMinutes: 700, days: 2 })).toEqual([]);
  });
});

describe('buildSchedule', () => {
  test('empty inputs', () => {
    const r = run([], [win(0, 60)]);
    expect(r.scheduled).toEqual([]);
    expect(r.unscheduled).toEqual([]);
    expect(r.timeline).toEqual([]);
    expect(r.scheduledMinutes).toBe(0);
    expect(buildSchedule({ tasks: null, windows: null, now: NOW }).scheduled).toEqual([]);
  });

  test('no study windows: nothing can be scheduled', () => {
    const r = run([task('a', 30, 600)], []);
    expect(r.scheduled).toEqual([]);
    expect(r.unscheduled[0].reason).toBe('not-enough-time');
    expect(r.unscheduled[0].availableMinutes).toBe(0);
  });

  test('one task that fits is placed at the start of the first window', () => {
    const r = run([task('a', 45, 600)], [win(0, 120)]);
    expect(ids(r.scheduled)).toEqual(['a']);
    expect(r.scheduled[0].blocks).toEqual([{ start: at(0), end: at(45) }]);
    expect(r.scheduled[0].slackMinutes).toBe(600 - 45);
    expect(r.scheduledMinutes).toBe(45);
  });

  test('multiple tasks are scheduled earliest deadline first, back to back', () => {
    const r = run([task('late', 30, 500), task('soon', 30, 100), task('mid', 30, 300)], [win(0, 200)]);
    expect(ids(r.scheduled)).toEqual(['soon', 'mid', 'late']);
    expect(r.timeline.map((e) => [rel(e.start), rel(e.end)])).toEqual([[0, 30], [30, 60], [60, 90]]);
  });

  test('duplicate deadlines: higher importance first, then input order', () => {
    const r = run(
      [
        task('low', 10, 300, { importance: 1 }),
        task('high', 10, 300, { importance: 5 }),
        task('midA', 10, 300, { importance: 3 }),
        task('midB', 10, 300, { importance: 3 }),
      ],
      [win(0, 200)]
    );
    expect(ids(r.scheduled)).toEqual(['high', 'midA', 'midB', 'low']);
  });

  test('overdue tasks are never scheduled', () => {
    const r = run([task('past', 30, -60), task('now', 30, 0), task('ok', 30, 300)], [win(0, 200)]);
    expect(ids(r.scheduled)).toEqual(['ok']);
    const reasons = r.unscheduled.map((u) => u.reason);
    expect(reasons).toEqual(['overdue', 'overdue']);
  });

  test('invalid or missing durations are rejected with a reason', () => {
    const r = run(
      [
        task('none', undefined, 300),
        task('zero', 0, 300),
        task('negative', -5, 300),
        task('nan', NaN, 300),
        task('text', '30', 300),
        task('ok', 30, 300),
      ],
      [win(0, 200)]
    );
    expect(ids(r.scheduled)).toEqual(['ok']);
    expect(r.unscheduled.length).toBe(5);
    r.unscheduled.forEach((u) => expect(u.reason).toBe('invalid-duration'));
  });

  test('invalid or missing deadline is rejected', () => {
    const r = run([{ id: 'x', estimatedMinutes: 30, deadline: null, completed: false }], [win(0, 200)]);
    expect(r.scheduled).toEqual([]);
    expect(r.unscheduled[0].reason).toBe('invalid-deadline');
  });

  test('completed tasks are ignored entirely', () => {
    const r = run([task('done', 30, 300, { completed: true }), task('ok', 30, 300)], [win(0, 200)]);
    expect(ids(r.scheduled)).toEqual(['ok']);
    expect(r.unscheduled).toEqual([]);
  });

  test('insufficient total study time: task is left out with the shortage reported', () => {
    const r = run([task('big', 90, 1000)], [win(0, 60)]);
    expect(r.scheduled).toEqual([]);
    expect(r.unscheduled[0].reason).toBe('not-enough-time');
    expect(r.unscheduled[0].neededMinutes).toBe(90);
    expect(r.unscheduled[0].availableMinutes).toBe(60);
  });

  test('task that cannot fit BEFORE its deadline is left out even if later time is free', () => {
    const r = run([task('tight', 120, 60)], [win(0, 600)]);
    expect(r.scheduled).toEqual([]);
    expect(r.unscheduled[0].reason).toBe('not-enough-time');
    expect(r.unscheduled[0].availableMinutes).toBe(60);
  });

  test('a task is split across study sessions when needed', () => {
    const r = run([task('long', 90, 300)], [win(0, 60), win(120, 180)]);
    expect(r.scheduled[0].blocks).toEqual([
      { start: at(0), end: at(60) },
      { start: at(120), end: at(150) },
    ]);
    expect(r.timeline.map((e) => [e.part, e.parts])).toEqual([[1, 2], [2, 2]]);
  });

  test('never schedules study time after the deadline', () => {
    const r = run([task('a', 30, 40)], [win(0, 100)]);
    expect(rel(r.scheduled[0].blocks[0].end)).toBe(30);
    const r2 = run([task('b', 50, 40)], [win(0, 100)]);
    expect(r2.scheduled).toEqual([]);
  });

  test('a task that does not fit uses up no study time', () => {
    const r = run([task('impossible', 500, 50), task('fine', 30, 300)], [win(0, 120)]);
    expect(ids(r.scheduled)).toEqual(['fine']);
    expect(r.scheduled[0].blocks[0].start).toBe(at(0));
  });

  test('finds a full schedule whenever one exists (EDF is optimal for that)', () => {
    // cumulative work never exceeds each deadline: 40<=50, 70<=80, 120<=120
    const r = run([task('c', 50, 120), task('a', 40, 50), task('b', 30, 80)], [win(0, 120)]);
    expect(ids(r.scheduled)).toEqual(['a', 'b', 'c']);
    expect(r.unscheduled).toEqual([]);
  });

  test('KNOWN LIMITATION: skipping a task can schedule fewer tasks than optimal', () => {
    // One long task due first blocks three short tasks that would all fit without it.
    const tasks = [
      task('long', 60, 60),
      task('s1', 10, 65),
      task('s2', 10, 65),
      task('s3', 10, 65),
    ];
    const r = run(tasks, [win(0, 100)]);
    expect(ids(r.scheduled)).toEqual(['long']); // greedy result: 1 task
    expect(r.unscheduled.length).toBe(3);       // (dropping 'long' would fit all 3)
  });

  test('does not modify its inputs', () => {
    const tasks = [task('b', 30, 300), task('a', 30, 100)];
    const windows = [win(0, 200)];
    const tCopy = JSON.stringify(tasks);
    const wCopy = JSON.stringify(windows);
    run(tasks, windows);
    expect(JSON.stringify(tasks)).toBe(tCopy);
    expect(JSON.stringify(windows)).toBe(wCopy);
  });

  test('invariants hold on many pseudo-random inputs', () => {
    for (let round = 0; round < 40; round++) {
      const tasks = Array.from({ length: 12 }, (_, i) =>
        task('t' + i, 10 + ((i * 17 + round * 7) % 70), 30 + ((i * 53 + round * 11) % 500),
          { importance: 1 + ((i + round) % 5) })
      );
      const windows = [win(0, 90), win(200, 320), win(400, 480), win(600, 700)];
      const r = run(tasks, windows);
      const blocks = r.timeline;
      for (let k = 0; k < blocks.length; k++) {
        const b = blocks[k];
        expect(b.end > b.start).toBe(true);
        expect(b.end <= toMs(b.task.deadline)).toBe(true);                     // before deadline
        expect(windows.some((w) => b.start >= w.start && b.end <= w.end)).toBe(true); // inside a window
        if (k > 0) expect(blocks[k - 1].end <= b.start).toBe(true);            // no overlap
      }
      r.scheduled.forEach((s) => {
        const total = s.blocks.reduce((sum, b) => sum + mins(b.end - b.start), 0);
        expect(total).toBe(s.task.estimatedMinutes);                            // full duration
      });
      expect(r.scheduled.length + r.unscheduled.length).toBe(tasks.length);    // nothing lost
    }
  });
});

function toMs(value) {
  return value instanceof Date ? value.getTime() : Number(value);
}