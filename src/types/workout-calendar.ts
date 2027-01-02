
export interface WorkoutPlan {
  id: string;
  name: string;
  color: string;
  exercises: string[];
  duration?: number;
  templateId?: string | null;
}

export interface WorkoutCalendarData {
  plans: WorkoutPlan[];
  scheduledWorkouts: { [date: string]: string[] };
}
