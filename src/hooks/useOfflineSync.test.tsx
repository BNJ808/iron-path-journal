import { renderHook, waitFor, cleanup } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, it, expect, vi } from 'vitest';
import { useOfflineSync } from './useOfflineSync';
const mock = vi.hoisted(() => ({ create: vi.fn(), update: vi.fn(), remove: vi.fn(), records: [] as any[] }));
vi.mock('./useNetworkStatus', () => ({ useNetworkStatus: () => ({ isOnline: true }) }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'owner' } }) }));
vi.mock('./useWorkouts', () => ({ useWorkouts: () => ({ createWorkout: mock.create, updateWorkout: mock.update }) }));
vi.mock('./useOfflineStorage', () => ({ useOfflineStorage: () => ({ pendingActions: [], offlineWorkouts: mock.records, removePendingAction: vi.fn(), removeOfflineWorkout: mock.remove, hasPendingActions: false }) }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
it('synchronise une séance locale une seule fois en conservant date, forme et statut', async () => {
  const workout = { id: 'local-session', user_id: 'owner', date: '2026-12-20T10:00:00Z', ended_at: '2026-12-20T11:00:00Z', exercises: [], status: 'completed', check_in: { sleep: 4, energy: 4, soreness: 5 } };
  mock.records = [workout, { ...workout, id: 'other', user_id: 'someone-else' }];
  mock.create.mockResolvedValue({ id: 'server-session' });
  const client = new QueryClient();
  renderHook(() => useOfflineSync(), { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
  await waitFor(() => expect(mock.remove).toHaveBeenCalledWith('local-session', undefined));
  expect(mock.create).toHaveBeenCalledTimes(1);
  expect(mock.create).toHaveBeenCalledWith(expect.objectContaining({ check_in: workout.check_in, date: workout.date, ended_at: workout.ended_at, status: 'completed' }));
  expect(mock.update).not.toHaveBeenCalled();
  client.clear();
});

it('conserve le check-in quand une séance serveur est synchronisée après des modifications hors ligne', async () => {
  const workout = { id: '12345678-1234-1234-1234-123456789abc', user_id: 'owner', date: '2026-12-20T10:00:00Z', exercises: [], status: 'completed', check_in: { sleep: 5, energy: 4, soreness: 3 } };
  mock.records = [workout];
  mock.update.mockResolvedValue(workout);
  const client = new QueryClient();
  renderHook(() => useOfflineSync(), { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
  await waitFor(() => expect(mock.remove).toHaveBeenCalledWith(workout.id, undefined));
  expect(mock.update).toHaveBeenCalledWith(expect.objectContaining({ workoutId: workout.id, check_in: workout.check_in, status: 'completed' }));
  expect(mock.create).not.toHaveBeenCalled();
  client.clear();
});
