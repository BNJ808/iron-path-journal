import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { checkInFields, getFormScore, getScoreColor, type WorkoutCheckIn } from '@/lib/workoutCheckIn';

export function WorkoutCheckInDialog({ open, onClose, onStart, busy }: {
  open: boolean; onClose: () => void; onStart: (checkIn?: WorkoutCheckIn) => void; busy: boolean;
}) {
  const [values, setValues] = useState<WorkoutCheckIn>({ sleep: 3, energy: 3, soreness: 3 });
  const score = getFormScore(values);
  return <Dialog open={open} onOpenChange={value => !value && !busy && onClose()}>
    <DialogContent className="max-w-sm rounded-xl" onEscapeKeyDown={e => busy && e.preventDefault()} onPointerDownOutside={e => busy && e.preventDefault()}>
      <DialogHeader>
        <DialogTitle>Votre forme du jour</DialogTitle>
        <DialogDescription>Un geste par curseur, puis c’est parti.</DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <div className="rounded-xl bg-secondary p-3 text-center" aria-live="polite">
          <span className="text-xs text-muted-foreground">Score de forme</span>
          <p data-testid="form-score" className={`text-3xl font-bold ${getScoreColor(score)}`}>{score}<span className="text-sm font-normal text-muted-foreground"> /100</span></p>
        </div>
        {checkInFields.map(field => <div key={field.key}>
          <div className="flex justify-between mb-2 text-sm font-medium"><span>{field.label}</span><span>{values[field.key]}/5</span></div>
          <Slider aria-label={field.label} min={1} max={5} step={1} value={[values[field.key]]} disabled={busy}
            onValueChange={([value]) => setValues(current => ({ ...current, [field.key]: value }))} className="py-2" />
          <div className="flex justify-between text-xs text-muted-foreground mt-1"><span>1 · {field.low}</span><span>5 · {field.high}</span></div>
        </div>)}
        <div className="flex gap-2 pt-1">
          <Button variant="ghost" disabled={busy} onClick={() => onStart()}>Passer</Button>
          <Button className="flex-1" disabled={busy} onClick={() => onStart(values)}>{busy ? 'Démarrage…' : 'Lancer la séance'}</Button>
        </div>
      </div>
    </DialogContent>
  </Dialog>;
}
