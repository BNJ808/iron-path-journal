import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';
import { useUserSettings } from './useUserSettings';

const mocks = vi.hoisted(() => ({ single: vi.fn(), upsert: vi.fn(), toast: vi.fn() }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'owner' } }) }));
vi.mock('sonner', () => ({ toast: { error: mocks.toast } }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => {
  const chain = { select: () => chain, eq: () => chain, single: mocks.single, upsert: mocks.upsert };
  return chain;
} } }));

afterEach(() => { cleanup(); vi.clearAllMocks(); });

const setup = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, wrapper };
};

it('conserve le choix masqué puis affiché après un changement de page, sans perdre les autres réglages', async () => {
  const stored = { theme: 'blue', calendarPlansVisible: true };
  mocks.single.mockImplementation(async () => ({ data: { settings: { ...stored } }, error: null }));
  mocks.upsert.mockImplementation(async (row) => {
    Object.assign(stored, row.settings);
    return { error: null };
  });
  const { client, wrapper } = setup();
  const first = renderHook(() => useUserSettings(), { wrapper });
  await waitFor(() => expect(first.result.current.isLoading).toBe(false));
  await act(async () => { await first.result.current.updateSettings({ calendarPlansVisible: false }); });
  first.unmount();
  const second = renderHook(() => useUserSettings(), { wrapper });
  await waitFor(() => expect(second.result.current.settings.calendarPlansVisible).toBe(false));
  await act(async () => { await second.result.current.updateSettings({ calendarPlansVisible: true }); });
  second.unmount();
  const third = renderHook(() => useUserSettings(), { wrapper });
  await waitFor(() => expect(third.result.current.settings.calendarPlansVisible).toBe(true));
  expect(mocks.upsert).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'owner', settings: { theme: 'blue', calendarPlansVisible: true } }));
  client.clear();
});

it('retrouve le choix enregistré après un rechargement complet', async () => {
  mocks.single.mockResolvedValue({ data: { settings: { calendarPlansVisible: false } }, error: null });
  const { client, wrapper } = setup();
  const { result } = renderHook(() => useUserSettings(), { wrapper });
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  expect(result.current.settings.calendarPlansVisible).toBe(false);
  client.clear();
});

it('garde le choix pendant une sauvegarde en cours et le restaure si elle échoue', async () => {
  mocks.single.mockResolvedValue({ data: { settings: { calendarPlansVisible: true } }, error: null });
  let finish: (value: unknown) => void;
  mocks.upsert.mockReturnValue(new Promise(resolve => { finish = resolve; }));
  const { client, wrapper } = setup();
  const first = renderHook(() => useUserSettings(), { wrapper });
  await waitFor(() => expect(first.result.current.isLoading).toBe(false));
  let saving: Promise<void>;
  act(() => { saving = first.result.current.updateSettings({ calendarPlansVisible: false }).catch(() => {}); });
  await waitFor(() => expect(first.result.current.settings.calendarPlansVisible).toBe(false));
  first.unmount();
  const second = renderHook(() => useUserSettings(), { wrapper });
  await waitFor(() => expect(second.result.current.isUpdating).toBe(true));
  expect(second.result.current.settings.calendarPlansVisible).toBe(false);
  await act(async () => { finish({ error: new Error('Save failed') }); await saving; });
  await waitFor(() => expect(second.result.current.settings.calendarPlansVisible).toBe(true));
  expect(mocks.toast).toHaveBeenCalledTimes(1);
  client.clear();
});