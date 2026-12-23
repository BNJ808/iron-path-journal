import type { Workout } from '@/types';
import { startOfDay, endOfDay } from 'date-fns';
import type { DateRange } from 'react-day-picker';

export interface WorkoutCheckIn { sleep: number; energy: number; soreness: number }
export const checkInFields = [
  { key: 'sleep', label: 'Sommeil', low: 'Très mauvais', high: 'Très bon', color: 'accent-blue' },
  { key: 'energy', label: 'Énergie', low: 'Très fatigué', high: 'Pleine forme', color: 'accent-orange' },
  { key: 'soreness', label: 'Courbatures', low: 'Beaucoup', high: 'Aucune', color: 'accent-purple' },
] as const;
export const isValidCheckIn = (value: unknown): value is WorkoutCheckIn => {
  if (!value || typeof value !== 'object') return false;
  return checkInFields.every(({ key }) => Number.isInteger(value[key]) && value[key] >= 1 && value[key] <= 5);
};
export const getFormScore = ({ sleep, energy, soreness }: WorkoutCheckIn) =>
  Math.ceil(((sleep + energy + soreness - 3) * 10) / 12) * 10;
export const getScoreColor = (score: number) => score >= 75 ? 'text-accent-green' : score >= 50 ? 'text-accent-orange' : 'text-accent-red';
export const getFormTimeline = (workouts: Workout[], range?: DateRange) => workouts
  .filter(w => w.status === 'completed' && isValidCheckIn(w.check_in) &&
    (!range?.from || new Date(w.date) >= startOfDay(range.from)) &&
    (!range?.to || new Date(w.date) <= endOfDay(range.to)))
  .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  .map(w => ({ timestamp: new Date(w.date).getTime(), score: getFormScore(w.check_in), ...w.check_in }));
