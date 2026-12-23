import { DayLogs, goalProgress, metricHistory, weekOf, workoutsInWeek } from './logs';

describe('logs', () => {
  const logs: DayLogs = {
    '2026-12-20': { workout: true, weight: 68 },
    '2026-12-21': { workout: true },
    '2026-12-23': { workout: true, weight: 67.5 },
    '2026-12-25': { weight: 67 },
  };

  it('counts workouts from Monday to Sunday', () => {
    expect(weekOf('2026-12-23')[0]).toBe('2026-12-21');
    expect(weekOf('2026-12-27')[6]).toBe('2026-12-27');
    expect(workoutsInWeek(logs, '2026-12-23')).toBe(2);
  });

  it('lists measurements up to the chosen date', () => {
    expect(metricHistory(logs, 'weight', '2026-12-23')).toEqual([68, 67.5]);
    expect(metricHistory(logs, 'waist', '2026-12-23')).toEqual([]);
  });

  it('measures progress from the first value, in either direction', () => {
    expect(goalProgress([68, 67.5], 60)).toBe(0.0625);
    expect(goalProgress([50, 52], 54)).toBe(0.5);
    expect(goalProgress([68, 70], 60)).toBe(0);
    expect(goalProgress([68], undefined)).toBeNull();
    expect(goalProgress([], 60)).toBeNull();
  });
});
