import { renderHook, act, cleanup } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, it, expect, vi } from 'vitest';
import { useWorkouts } from './useWorkouts';
const mocks = vi.hoisted(() => ({ insert: vi.fn(), single: vi.fn(), maybeSingle: vi.fn() }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'owner' } }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => {
  const chain = { select: () => chain, eq: () => chain, gte: () => chain, lt: () => chain, order: () => chain, limit: () => chain, maybeSingle: mocks.maybeSingle, single: mocks.single, insert: (value: unknown) => { mocks.insert(value); return chain; } };
  return chain;
} } }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
it('enregistre le check-in dans la même écriture que la nouvelle séance', async () => {
  mocks.maybeSingle.mockResolvedValue({ data: null, error: null });
  const checkIn = { sleep: 4, energy: 5, soreness: 3 };
  mocks.single.mockResolvedValue({ data: { id: 'workout', user_id: 'owner', date: '2026-12-23', status: 'in-progress', exercises: [], check_in: checkIn }, error: null });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { result } = renderHook(() => useWorkouts(), { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
  await act(async () => { await result.current.createWorkout({ check_in: checkIn }); });
  expect(mocks.insert).toHaveBeenCalledTimes(1);
  expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ user_id: 'owner', check_in: checkIn, status: 'in-progress' }));
  expect(client.getQueryData(['workout', 'today', 'owner'])).toEqual(expect.objectContaining({ check_in: checkIn }));
  client.clear();
});
it('Passer crée une séance avec un check-in nul, pas une note par défaut', async () => {
  mocks.maybeSingle.mockResolvedValue({ data: null, error: null });
  mocks.single.mockResolvedValue({ data: { id: 'workout', user_id: 'owner', date: '2026-12-23', status: 'in-progress', exercises: [], check_in: null }, error: null });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { result } = renderHook(() => useWorkouts(), { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
  await act(async () => { await result.current.createWorkout({}); });
  expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ check_in: null }));
  client.clear();
});
