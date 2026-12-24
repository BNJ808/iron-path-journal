
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { startOfToday } from 'date-fns';
import { Workout, ExerciseLog } from '@/types';
import { isValidCheckIn, type WorkoutCheckIn } from '@/lib/workoutCheckIn';
import { handleSupabaseError } from '@/utils/errorHandling';

export { type ExerciseLog };

export const useWorkouts = () => {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const userId = user?.id;

    const { data: todayWorkout, isLoading: isLoadingWorkout } = useQuery<Workout | null>({
        queryKey: ['workout', 'today', userId],
        queryFn: async () => {
            if (!userId) return null;

            const today = startOfToday();
            // check for workouts created today
            const { data, error } = await supabase
                .from('workouts')
                .select('*')
                .eq('user_id', userId)
                .eq('status', 'in-progress')
                .gte('date', today.toISOString())
                .lt('date', new Date(today.getTime() + 24 * 60 * 60 * 1000).toISOString())
                .order('date', { ascending: false })
                .limit(1)
                .maybeSingle();

            if (error) {
                handleSupabaseError(error, 'récupération de l\'entraînement du jour');
                throw error;
            }
            
            if (data) {
                return { ...data, check_in: isValidCheckIn(data.check_in) ? data.check_in : null, exercises: (data.exercises as unknown as ExerciseLog[]) || [] } as Workout;
            }
            return null;
        },
        enabled: !!userId,
    });

    const createWorkoutMutation = useMutation({
        mutationFn: async (newWorkout?: { exercises?: ExerciseLog[], notes?: string, check_in?: WorkoutCheckIn, date?: string, status?: string, ended_at?: string | null }) => {
            if (!userId) throw new Error("User not authenticated");
            
            const { data, error } = await supabase
                .from('workouts')
                .insert({
                    user_id: userId,
                    date: newWorkout?.date || new Date().toISOString(),
                    exercises: newWorkout?.exercises as any || [],
                    notes: newWorkout?.notes,
                    status: newWorkout?.status || 'in-progress',
                    ended_at: newWorkout?.ended_at,
                    check_in: newWorkout?.check_in ? { ...newWorkout.check_in } : null,
                })
                .select()
                .single();

            if (error) {
                handleSupabaseError(error, 'création d\'entraînement');
                throw error;
            }
            return { ...data, check_in: isValidCheckIn(data.check_in) ? data.check_in : null, exercises: (data.exercises as unknown as ExerciseLog[]) || [] } as Workout;
        },
        onSuccess: (data) => {
            queryClient.setQueryData(['workout', 'today', userId], data);
            queryClient.invalidateQueries({ queryKey: ['workouts', userId] });
        },
    });

    const updateWorkoutMutation = useMutation({
        mutationFn: async (updatedWorkout: { workoutId: string; exercises?: ExerciseLog[], notes?: string, status?: string, ended_at?: string | null, check_in?: WorkoutCheckIn | null }) => {
            if (!userId) throw new Error("User not authenticated");

            const { workoutId, ...updateData } = updatedWorkout;

            const { data, error } = await supabase
                .from('workouts')
                .update(updateData as any)
                .eq('id', workoutId)
                .select()
                .single();
            
            if (error) {
                handleSupabaseError(error, 'mise à jour d\'entraînement');
                throw error;
            }
            return { ...data, check_in: isValidCheckIn(data.check_in) ? data.check_in : null, exercises: (data.exercises as unknown as ExerciseLog[]) || [] } as Workout;
        },
        onSuccess: (data) => {
            if (data.status === 'completed') {
                queryClient.removeQueries({ queryKey: ['workout', 'today', userId] });
                queryClient.invalidateQueries({ queryKey: ['workouts', userId] });
            } else {
                queryClient.setQueryData(['workout', 'today', userId], data);
            }
        },
    });

    const deleteWorkoutMutation = useMutation({
        mutationFn: async (workoutId: string) => {
            if (!userId) throw new Error("User not authenticated");

            const { error } = await supabase
                .from('workouts')
                .delete()
                .eq('id', workoutId);
            
            if (error) {
                handleSupabaseError(error, 'suppression d\'entraînement');
                throw error;
            }
        },
        onSuccess: () => {
            queryClient.setQueryData(['workout', 'today', userId], null);
        },
    });

    return {
        todayWorkout,
        isLoadingWorkout,
        createWorkout: createWorkoutMutation.mutateAsync,
        updateWorkout: updateWorkoutMutation.mutateAsync,
        deleteWorkout: deleteWorkoutMutation.mutateAsync,
    };
};
