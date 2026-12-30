import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useWorkoutTemplateActions } from './useWorkoutTemplateActions';
import type { WorkoutTemplate } from './useWorkoutTemplates';

const mock = vi.hoisted(() => ({ create: vi.fn(), performances: vi.fn(), notes: vi.fn() }));
vi.mock('./useOfflineWorkouts', () => ({ useOfflineWorkouts: () => ({ todayWorkout: null, createWorkout: mock.create }) }));
vi.mock('./useWorkoutTemplates', () => ({ useWorkoutTemplates: () => ({ createTemplate: vi.fn() }) }));
vi.mock('./useExerciseLastPerformance', () => ({ useExerciseLastPerformance: () => ({ getLastPerformances: mock.performances, getLastNotes: mock.notes }) }));

const template: WorkoutTemplate = {
  id: 'template', user_id: 'owner', name: 'Séance personnalisée', created_at: '',
  exercises: [{ id: 'exercise', exerciseId: 'bench', name: 'Développé couché', notes: 'Note du modèle',
    sets: [{ id: 'set', reps: '10', weight: '20', completed: false }] }],
};
const checkIn = { sleep: 5, energy: 4, soreness: 3 };
beforeEach(() => {
  mock.create.mockResolvedValue({ id: 'created' });
  mock.performances.mockResolvedValue({});
  mock.notes.mockResolvedValue({});
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.resetAllMocks(); });

it('démarre hors ligne sans demander les dernières performances et conserve le check-in', async () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  const { result } = renderHook(() => useWorkoutTemplateActions());
  await act(async () => { await result.current.handleStartFromTemplate(template, checkIn); });
  expect(mock.performances).not.toHaveBeenCalled();
  expect(mock.notes).not.toHaveBeenCalled();
  expect(mock.create).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ check_in: checkIn,
    exercises: [expect.objectContaining({ notes: 'Note du modèle', sets: [expect.objectContaining({ reps: '10', weight: '20', completed: false })] })] }));
});

it('interrompt les lectures bloquées à la coupure réseau et démarre une seule séance', async () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  mock.performances.mockImplementation(() => new Promise(() => {}));
  mock.notes.mockImplementation(() => new Promise(() => {}));
  const { result } = renderHook(() => useWorkoutTemplateActions());
  const start = result.current.handleStartFromTemplate(template, checkIn);
  await act(async () => { window.dispatchEvent(new Event('offline')); await start; });
  expect(mock.performances.mock.calls[0][1].aborted).toBe(true);
  expect(mock.create).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ check_in: checkIn }));
});

it('ne laisse pas les lectures facultatives figer le check-in plus de deux secondes', async () => {
  vi.useFakeTimers();
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  mock.performances.mockImplementation(() => new Promise(() => {}));
  mock.notes.mockImplementation(() => new Promise(() => {}));
  const { result } = renderHook(() => useWorkoutTemplateActions());
  const start = result.current.handleStartFromTemplate(template, checkIn);
  await act(async () => { await vi.advanceTimersByTimeAsync(2000); await start; });
  expect(mock.create).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ check_in: checkIn }));
});

it('continue à utiliser les dernières performances lorsque la connexion répond', async () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  mock.performances.mockResolvedValue({ bench: [{ reps: 12, weight: 30 }] });
  mock.notes.mockResolvedValue({ bench: 'Dernière note' });
  const { result } = renderHook(() => useWorkoutTemplateActions());
  await act(async () => { await result.current.handleStartFromTemplate(template, checkIn); });
  expect(mock.create).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    exercises: [expect.objectContaining({ notes: 'Dernière note', sets: [expect.objectContaining({ reps: '12', weight: '30', completed: false })] })] }));
});