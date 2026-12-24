import { useWorkouts as useOriginalWorkouts } from './useWorkouts';
import { useOfflineStorage } from './useOfflineStorage';
import { useNetworkStatus } from './useNetworkStatus';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { nanoid } from 'nanoid';
import { format } from 'date-fns';
import type { WorkoutCheckIn } from '@/lib/workoutCheckIn';
import type { Workout, ExerciseLog } from '@/types';

// Export the type for other files to use
export type { ExerciseLog } from '@/types';

export const useOfflineWorkouts = () => {
  const originalHook = useOriginalWorkouts();
  const { isOnline } = useNetworkStatus();
  const { user } = useAuth();
  const { 
    saveOfflineWorkout, 
    savePendingAction, 
    offlineWorkouts 
  } = useOfflineStorage();

  // Fusionner les entraînements en ligne et hors ligne
  const getTodayWorkout = () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const localWorkout = offlineWorkouts.find(w =>
      w.user_id === user?.id && w.status === 'in-progress' &&
      format(new Date(w.date), 'yyyy-MM-dd') === today
    );
    // Unsynced edits are newer than the server copy.
    const serverWorkout = originalHook.todayWorkout;
    if (serverWorkout && offlineWorkouts.some(w => w.user_id === user?.id && w.id === serverWorkout.id)) {
      return localWorkout || null;
    }
    return localWorkout || serverWorkout || null;
  };

  const createWorkout = async (newWorkout?: { exercises?: ExerciseLog[], notes?: string, check_in?: WorkoutCheckIn }) => {
    if (!user) throw new Error("User not authenticated");
    
    // Read the current network state, not the render before optional async reads.
    if (navigator.onLine) {
      return originalHook.createWorkout(newWorkout);
    }
    
    // Mode hors ligne
    const offlineWorkout: Workout = {
      id: nanoid(),
      user_id: user.id,
      date: new Date().toISOString(),
      exercises: newWorkout?.exercises || [],
      notes: newWorkout?.notes,
      check_in: newWorkout?.check_in || null,
      status: 'in-progress',
    };
    
    const savedWorkout = saveOfflineWorkout(offlineWorkout);

    
    toast.info("Entraînement créé hors ligne. Il sera synchronisé automatiquement.");
    return savedWorkout;
  };

  const updateWorkout = async (updatedWorkout: { 
    workoutId: string; 
    exercises?: ExerciseLog[], 
    notes?: string, 
    status?: string, 
    ended_at?: string | null,
    check_in?: WorkoutCheckIn | null
  }) => {
    if (!user) throw new Error("User not authenticated");
    
    const queuedWorkout = offlineWorkouts.find(w => w.id === updatedWorkout.workoutId && w.user_id === user.id);
    if (isOnline && !queuedWorkout) {
      return originalHook.updateWorkout(updatedWorkout);
    }
    
    // Mode hors ligne
    const existingWorkout = queuedWorkout || getTodayWorkout();
    if (!existingWorkout || existingWorkout.id !== updatedWorkout.workoutId) throw new Error("Aucun entraînement à mettre à jour");
    
    const updatedOfflineWorkout: Workout = {
      ...existingWorkout,
      check_in: updatedWorkout.check_in !== undefined ? updatedWorkout.check_in : existingWorkout.check_in,
      exercises: updatedWorkout.exercises || existingWorkout.exercises,
      notes: updatedWorkout.notes !== undefined ? updatedWorkout.notes : existingWorkout.notes,
      status: updatedWorkout.status || existingWorkout.status,
      ended_at: updatedWorkout.ended_at !== undefined ? updatedWorkout.ended_at : existingWorkout.ended_at,
    };
    
    const savedWorkout = saveOfflineWorkout(updatedOfflineWorkout);

    
    if (updatedWorkout.status === 'completed') {
      toast.info("Entraînement terminé hors ligne. Il sera synchronisé automatiquement.");
    }
    
    return savedWorkout;
  };

  const deleteWorkout = async (workoutId: string) => {
    if (!user) throw new Error("User not authenticated");
    
    if (isOnline) {
      return originalHook.deleteWorkout(workoutId);
    }
    
    // Mode hors ligne - simplement supprimer du stockage local
    const offlineWorkout = offlineWorkouts.find(w => w.id === workoutId);
    if (offlineWorkout) {
      // Si c'est un entraînement créé hors ligne, on peut le supprimer directement
      toast.info("Entraînement supprimé du stockage local.");
    } else {
      // Si c'est un entraînement existant, on doit enregistrer l'action
      savePendingAction({
        type: 'delete',
        data: { workoutId },
      });
      toast.info("Suppression programmée. Sera effectuée lors de la synchronisation.");
    }
  };

  return {
    todayWorkout: getTodayWorkout(),
    isLoadingWorkout: isOnline && !getTodayWorkout() && originalHook.isLoadingWorkout,
    createWorkout,
    updateWorkout,
    deleteWorkout,
  };
};
