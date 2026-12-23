import { describe, it, expect } from 'vitest';
import { getFormScore, getScoreColor, getFormTimeline, isValidCheckIn } from './workoutCheckIn';
import type { Workout } from '@/types';
describe('score de forme', () => {
  it('met les trois critères dans le même sens sur 0–100', () => {
    expect(getFormScore({ sleep: 1, energy: 1, soreness: 1 })).toBe(0);
    expect(getFormScore({ sleep: 3, energy: 3, soreness: 3 })).toBe(50);
    expect(getFormScore({ sleep: 5, energy: 5, soreness: 5 })).toBe(100);
    expect(getFormScore({ sleep: 3, energy: 3, soreness: 5 })).toBeGreaterThan(getFormScore({ sleep: 3, energy: 3, soreness: 1 }));
  });
  it('arrondit à la dizaine supérieure et non au dixième ou à l’entier', () => {
    expect(getFormScore({ sleep: 4, energy: 4, soreness: 3 })).toBe(70);
    expect(getFormScore({ sleep: 4, energy: 4, soreness: 4 })).toBe(80);
    expect(getFormScore({ sleep: 2, energy: 2, soreness: 2 })).toBe(30);
  });
  it('applique les seuils rouge <50, orange <75, vert ≥75', () => {
    expect(getScoreColor(49)).toBe('text-accent-red');
    expect(getScoreColor(50)).toBe('text-accent-orange');
    expect(getScoreColor(74)).toBe('text-accent-orange');
    expect(getScoreColor(75)).toBe('text-accent-green');
  });
  it('n’invente pas de score si le check-in est absent ou invalide', () => {
    expect(isValidCheckIn(null)).toBe(false);
    expect(isValidCheckIn({ sleep: 6, energy: 3, soreness: 3 })).toBe(false);
  });
  it('filtre les séances terminées avec check-in sur les journées inclusives choisies', () => {
    const base = { id: 'w', user_id: 'u', exercises: [], status: 'completed', check_in: { sleep: 3, energy: 3, soreness: 3 } };
    const workouts = [
      { ...base, date: new Date(2026, 11, 23, 23).toISOString() },
      { ...base, date: new Date(2026, 11, 22, 10).toISOString() },
      { ...base, date: new Date(2026, 11, 23, 10).toISOString(), check_in: null },
      { ...base, date: new Date(2026, 11, 23, 10).toISOString(), status: 'in-progress' },
    ] as Workout[];
    expect(getFormTimeline(workouts, { from: new Date(2026, 11, 23), to: new Date(2026, 11, 23) })).toHaveLength(1);
    expect(getFormTimeline(workouts)).toHaveLength(2);
  });
});
