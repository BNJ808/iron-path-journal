import { renderHook, act, cleanup } from '@testing-library/react';
import { afterEach, it, expect, vi } from 'vitest';
import { useOfflineWorkouts } from './useOfflineWorkouts';
const mock = vi.hoisted(() => ({ online: false, today: null as any, create: vi.fn(), update: vi.fn() }));
vi.mock('./useWorkouts', () => ({ useWorkouts: () => ({ todayWorkout: mock.today, createWorkout: mock.create, updateWorkout: mock.update }) }));
vi.mock('./useNetworkStatus', () => ({ useNetworkStatus: () => ({ isOnline: mock.online }) }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'owner' } }) }));
afterEach(() => { cleanup(); localStorage.clear(); vi.clearAllMocks(); mock.online = false; mock.today = null; });
it('garde la forme depuis le démarrage hors ligne jusqu’à la fin de séance, même après retour en ligne', async () => {
  const { result, rerender } = renderHook(() => useOfflineWorkouts());
  const checkIn = { sleep: 5, energy: 4, soreness: 3 };
  await act(async () => { await result.current.createWorkout({ check_in: checkIn }); });
  expect(result.current.todayWorkout?.check_in).toEqual(checkIn);
  const id = result.current.todayWorkout!.id;
  mock.online = true; rerender();
  await act(async () => { await result.current.updateWorkout({ workoutId: id, status: 'completed' }); });
  expect(mock.update).not.toHaveBeenCalled();
  expect(JSON.parse(localStorage.getItem('offlineWorkouts')!)[0]).toEqual(expect.objectContaining({ check_in: checkIn, status: 'completed' }));
});
it('ne montre pas le check-in hors ligne d’un autre compte', () => {
  localStorage.setItem('offlineWorkouts', JSON.stringify([{ id: 'other', user_id: 'someone-else', date: new Date().toISOString(), status: 'in-progress', exercises: [], check_in: { sleep: 5, energy: 5, soreness: 5 } }]));
  const { result } = renderHook(() => useOfflineWorkouts());
  expect(result.current.todayWorkout).toBeNull();
});
