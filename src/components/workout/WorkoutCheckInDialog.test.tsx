import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { WorkoutCheckInDialog } from './WorkoutCheckInDialog';
afterEach(cleanup);
describe('check-in de démarrage', () => {
  it('offre trois curseurs glissants 1–5 et un score calculé immédiatement', () => {
    const onStart = vi.fn();
    render(<WorkoutCheckInDialog open onClose={() => {}} onStart={onStart} busy={false} />);
    expect(screen.getAllByRole('slider')).toHaveLength(3);
    for (const slider of screen.getAllByRole('slider')) {
      expect(slider).toHaveAttribute('aria-valuemin', '1');
      expect(slider).toHaveAttribute('aria-valuemax', '5');
    }
    expect(screen.getByTestId('form-score')).toHaveTextContent('50');
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Sommeil' }), { key: 'End' });
    expect(screen.getByTestId('form-score')).toHaveTextContent('70');
    fireEvent.click(screen.getByRole('button', { name: 'Lancer la séance' }));
    expect(onStart).toHaveBeenCalledWith({ sleep: 5, energy: 3, soreness: 3 });
  });
  it('Passer ne sauvegarde aucune note', () => {
    const onStart = vi.fn();
    render(<WorkoutCheckInDialog open onClose={() => {}} onStart={onStart} busy={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Passer' }));
    expect(onStart).toHaveBeenCalledWith();
  });
});
