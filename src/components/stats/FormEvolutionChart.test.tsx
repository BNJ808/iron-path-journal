import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { afterEach, it, expect, vi } from 'vitest';
import { FormEvolutionChart } from './FormEvolutionChart';
vi.mock('recharts', () => ({ ResponsiveContainer: ({ children }) => <div>{children}</div>, LineChart: ({ children }) => <div>{children}</div>, Line: ({ name }) => <span data-testid="line">{name}</span>, XAxis: () => null, YAxis: () => null, CartesianGrid: () => null, Tooltip: () => null }));
afterEach(cleanup);
it('affiche global, les trois détails ou tout et permet de masquer une courbe individuellement', () => {
  render(<FormEvolutionChart workouts={[{ id: 'w', user_id: 'u', date: '2026-12-23T10:00:00Z', status: 'completed', exercises: [], check_in: { sleep: 4, energy: 4, soreness: 4 } }]} />);
  expect(screen.getAllByTestId('line')).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: 'Détail' }));
  expect(screen.getAllByTestId('line').map(e => e.textContent)).toEqual(['Sommeil', 'Énergie', 'Courbatures']);
  fireEvent.click(screen.getByRole('button', { name: 'Tout' }));
  expect(screen.getAllByTestId('line')).toHaveLength(4);
  fireEvent.click(screen.getByRole('checkbox', { name: 'Sommeil /5' }));
  expect(screen.getAllByTestId('line').map(e => e.textContent)).toEqual(['Global', 'Énergie', 'Courbatures']);
});
