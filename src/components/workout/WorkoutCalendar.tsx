
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, Eye, EyeOff, Trash2 } from 'lucide-react';
import { startOfMonth, endOfMonth, eachDayOfInterval, startOfWeek, endOfWeek, format } from 'date-fns';
import { DndContext, DragOverlay, pointerWithin } from '@dnd-kit/core';
import { CalendarHeader } from './calendar/CalendarHeader';
import { WorkoutPlansSection } from './calendar/WorkoutPlansSection';
import { CalendarGrid } from './calendar/CalendarGrid';
import { useDragAndDropSync } from './calendar/useDragAndDropSync';
import { useWorkoutCalendarSync } from '@/hooks/useWorkoutCalendarSync';
import { useWorkoutHistory } from '@/hooks/useWorkoutHistory';
import { useManualDayValidations } from '@/hooks/useManualDayValidations';
import { useUserSettings } from '@/hooks/useUserSettings';

// Re-export types for backward compatibility
export type { WorkoutPlan } from '@/types/workout-calendar';

export const WorkoutCalendar = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isDeleteMode, setIsDeleteMode] = useState(false);
  const { settings, isLoading: isLoadingSettings, isUpdating, updateSettings } = useUserSettings();
  const arePlansVisible = settings.calendarPlansVisible ?? true;
  
  const {
    calendar,
    isLoading,
    addPlan,
    updatePlan,
    deletePlan,
    addPlanToDate,
    removePlanFromDate
  } = useWorkoutCalendarSync();

  const { workouts } = useWorkoutHistory();
  const { validatedDates, addValidation, removeValidation } = useManualDayValidations();

  console.log('Raw workouts from useWorkoutHistory:', workouts);

  const {
    sensors,
    activePlan,
    handleDragStart,
    handleDragEnd
  } = useDragAndDropSync(calendar, addPlanToDate);

  // Extract completed workout dates - ensure consistent date formatting
  const completedWorkouts = workouts.map(workout => {
    console.log('Processing workout:', workout);
    const workoutDate = new Date(workout.date);
    // Reset hours to avoid timezone issues
    workoutDate.setHours(0, 0, 0, 0);
    const formatted = format(workoutDate, 'yyyy-MM-dd');
    console.log(`Workout date ${workout.date} formatted to ${formatted}`);
    return formatted;
  });

  console.log('Completed workouts dates:', completedWorkouts);
  console.log('All workouts:', workouts.map(w => ({ date: w.date, formatted: format(new Date(w.date), 'yyyy-MM-dd') })));

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const calendarDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  // Grouper les jours par semaine
  const weeks = [];
  for (let i = 0; i < calendarDays.length; i += 7) {
    weeks.push(calendarDays.slice(i, i + 7));
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-accent-blue" />
              Plans d'entrainement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <p>Chargement du calendrier...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-accent-blue" />
              Planification
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  void updateSettings({ calendarPlansVisible: !arePlansVisible }).catch(() => {
                    // useUserSettings restores the previous choice and reports the failed save.
                  });
                }}
                disabled={isLoadingSettings || isUpdating}
                aria-pressed={arePlansVisible}
                className="gap-2"
                aria-label={arePlansVisible ? 'Masquer les plans' : 'Afficher les plans'}
              >
                {arePlansVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                <span className="hidden sm:inline">{arePlansVisible ? 'Masquer les plans' : 'Afficher les plans'}</span>
              </Button>
              <Button
                variant={isDeleteMode ? "destructive" : "outline"}
                size="sm"
                onClick={() => setIsDeleteMode(!isDeleteMode)}
                aria-label={isDeleteMode ? 'Quitter le mode suppression' : 'Supprimer une planification'}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <DndContext
            sensors={sensors}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            collisionDetection={pointerWithin}
          >
            {arePlansVisible && (
              <WorkoutPlansSection
                plans={calendar.plans}
                onAdd={addPlan}
                onUpdate={updatePlan}
                onDelete={deletePlan}
              />
            )}

            <CalendarHeader currentDate={currentDate} onDateChange={setCurrentDate} />

            <CalendarGrid
              weeks={weeks}
              currentDate={currentDate}
              scheduledWorkouts={calendar.scheduledWorkouts}
              plans={calendar.plans}
              onRemovePlan={removePlanFromDate}
              isDeleteMode={isDeleteMode}
              completedWorkouts={completedWorkouts}
              manuallyValidatedDates={validatedDates}
              onManualValidate={(date, note) => addValidation({ date, note })}
              onRemoveManualValidation={(date) => removeValidation(date)}
            />

            <DragOverlay>
              {activePlan && (
                <div className={`${activePlan.color} text-white px-4 py-3 rounded-xl text-sm font-medium shadow-xl border-2 border-background/30 backdrop-blur-sm`}>
                  {activePlan.name}
                </div>
              )}
            </DragOverlay>
          </DndContext>
        </CardContent>
      </Card>
    </div>
  );
};
