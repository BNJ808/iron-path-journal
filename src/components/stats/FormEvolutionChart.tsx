import { useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import type { DateRange } from 'react-day-picker';
import type { Workout } from '@/types';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { checkInFields, getFormTimeline } from '@/lib/workoutCheckIn';

export function FormEvolutionChart({ workouts = [], dateRange }: { workouts?: Workout[]; dateRange?: DateRange }) {
  const [visible, setVisible] = useState<string[]>(['score']);
  const data = getFormTimeline(workouts, dateRange);
  const fields = [{ key: 'score', label: 'Global', color: 'accent-green' }, ...checkInFields];
  const details = checkInFields.some(field => visible.includes(field.key));
  return <section className="app-card p-4 space-y-4">
    <h3 className="font-semibold text-lg">Évolution de la forme</h3>
    <div className="flex flex-wrap gap-2" aria-label="Mode d’affichage de la forme">
      <Button size="sm" variant={visible.length === 1 && visible[0] === 'score' ? 'default' : 'outline'} onClick={() => setVisible(['score'])}>Global</Button>
      <Button size="sm" variant={visible.length === 3 && !visible.includes('score') ? 'default' : 'outline'} onClick={() => setVisible(checkInFields.map(f => f.key))}>Détail</Button>
      <Button size="sm" variant={visible.length === 4 ? 'default' : 'outline'} onClick={() => setVisible(fields.map(f => f.key))}>Tout</Button>
    </div>
    <div className="flex flex-wrap gap-x-4 gap-y-2">
      {fields.map(field => <label key={field.key} className="flex items-center gap-2 text-xs cursor-pointer">
        <Checkbox checked={visible.includes(field.key)} onCheckedChange={checked => setVisible(current => checked ? [...current, field.key] : current.filter(key => key !== field.key))} />
        <span style={{ color: `hsl(var(--${field.color}))` }}>{field.label} {field.key === 'score' ? '/100' : '/5'}</span>
      </label>)}
    </div>
    {!data.length ? <p className="py-12 text-center text-sm text-muted-foreground">Aucun check-in sur cette période.</p> : !visible.length ? <p className="py-12 text-center text-sm text-muted-foreground">Choisissez au moins une courbe à afficher.</p> :
      <div className="h-64 w-full" data-testid="form-chart">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 0, bottom: 8, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="timestamp" type="number" domain={['dataMin', 'dataMax']} tickFormatter={value => format(new Date(value), 'dd/MM')} stroke="hsl(var(--muted-foreground))" fontSize={11} />
            <YAxis yAxisId="global" hide={!visible.includes('score')} domain={[0, 100]} width={35} stroke="hsl(var(--muted-foreground))" fontSize={11} />
            <YAxis yAxisId="detail" hide={!details} orientation={visible.includes('score') ? 'right' : 'left'} domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} width={25} stroke="hsl(var(--muted-foreground))" fontSize={11} />
            <Tooltip labelFormatter={value => format(new Date(Number(value)), 'd MMM yyyy · HH:mm', { locale: fr })} formatter={(value, name) => [`${value}${name === 'Global' ? '/100' : '/5'}`, name]} contentStyle={{ background: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: 12 }} />
            {fields.filter(field => visible.includes(field.key)).map(field => <Line key={field.key} yAxisId={field.key === 'score' ? 'global' : 'detail'} type="linear" dataKey={field.key} name={field.label} stroke={`hsl(var(--${field.color}))`} strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />)}
          </LineChart>
        </ResponsiveContainer>
      </div>}
    <p className="text-xs text-muted-foreground">5 = meilleure forme pour chaque critère, y compris les courbatures.</p>
  </section>;
}
