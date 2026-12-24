import { renderHook, act, cleanup } from '@testing-library/react';
import { afterEach, it, expect } from 'vitest';
import { useOfflineStorage } from './useOfflineStorage';
const workout = { id: 'local', user_id: 'owner', date: new Date().toISOString(), status: 'in-progress', exercises: [], check_in: { sleep: 4, energy: 5, soreness: 3 } };
afterEach(() => { cleanup(); localStorage.clear(); });
it('partage immédiatement le check-in entre les différents utilisateurs de la file et le conserve après rechargement', () => {
  const creator = renderHook(() => useOfflineStorage());
  const reader = renderHook(() => useOfflineStorage());
  act(() => { creator.result.current.saveOfflineWorkout(workout); });
  expect(reader.result.current.offlineWorkouts[0].check_in).toEqual(workout.check_in);
  creator.unmount(); reader.unmount();
  const reloaded = renderHook(() => useOfflineStorage());
  expect(reloaded.result.current.offlineWorkouts[0].check_in).toEqual(workout.check_in);
});
it('ne perd pas les autres séances quand plusieurs suppressions suivent la synchronisation', () => {
  const { result } = renderHook(() => useOfflineStorage());
  act(() => {
    result.current.saveOfflineWorkout(workout);
    result.current.saveOfflineWorkout({ ...workout, id: 'second' });
  });
  expect(result.current.offlineWorkouts).toHaveLength(2);
  act(() => { result.current.removeOfflineWorkout('local'); result.current.removeOfflineWorkout('second'); });
  expect(result.current.offlineWorkouts).toEqual([]);
  expect(JSON.parse(localStorage.getItem('offlineWorkouts')!)).toEqual([]);
});
it('ne supprime pas une modification plus récente pendant une synchronisation', () => {
  const { result } = renderHook(() => useOfflineStorage());
  let initial: ReturnType<typeof result.current.saveOfflineWorkout>;
  act(() => { initial = result.current.saveOfflineWorkout(workout); });
  act(() => { result.current.saveOfflineWorkout({ ...workout, notes: 'updated' }); });
  act(() => { result.current.removeOfflineWorkout(workout.id, initial.pendingSyncId); });
  expect(result.current.offlineWorkouts[0].notes).toBe('updated');
});
