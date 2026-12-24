
import { useState, useEffect } from 'react';
import type { Workout } from '@/types';

interface PendingAction {
  id: string;
  type: 'create' | 'update' | 'delete';
  data: any;
  timestamp: number;
}

interface OfflineWorkout extends Workout {
  isOffline?: boolean;
  pendingSyncId?: string;
}

const storageChanged = 'workout-offline-storage-changed';
const readStored = <T,>(key: string): T[] => {
  const value = localStorage.getItem(key);
  return value ? JSON.parse(value) : [];
};
const writeStored = (key: string, value: unknown[]) => {
  // Do not report a successful offline save if storage failed.
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event(storageChanged));
};

export const useOfflineStorage = () => {
  const [pendingActions, setPendingActions] = useState<PendingAction[]>([]);
  const [offlineWorkouts, setOfflineWorkouts] = useState<OfflineWorkout[]>([]);

  // Charger les données hors ligne au démarrage
  useEffect(() => {
    const loadOfflineData = () => {
      try {
        const storedActions = localStorage.getItem('pendingWorkoutActions');
        const storedWorkouts = localStorage.getItem('offlineWorkouts');
        
        setPendingActions(storedActions ? JSON.parse(storedActions) : []);
        setOfflineWorkouts(storedWorkouts ? JSON.parse(storedWorkouts) : []);
      } catch (error) {
        console.error('Erreur lors du chargement des données hors ligne:', error);
      }
    };

    loadOfflineData();
    window.addEventListener(storageChanged, loadOfflineData);
    window.addEventListener('storage', loadOfflineData);
    return () => {
      window.removeEventListener(storageChanged, loadOfflineData);
      window.removeEventListener('storage', loadOfflineData);
    };
  }, []);

  // Sauvegarder les actions en attente
  const savePendingAction = (action: Omit<PendingAction, 'id' | 'timestamp'>) => {
    const newAction: PendingAction = {
      ...action,
      id: `pending_${Date.now()}_${Math.random()}`,
      timestamp: Date.now(),
    };
    
    const updatedActions = [...readStored<PendingAction>('pendingWorkoutActions'), newAction];
    writeStored('pendingWorkoutActions', updatedActions);

    return newAction.id;
  };

  // Sauvegarder un entraînement hors ligne
  const saveOfflineWorkout = (workout: Workout) => {
    const offlineWorkout: OfflineWorkout = {
      ...workout,
      isOffline: true,
      pendingSyncId: `offline_${Date.now()}_${Math.random()}`,
    };
    
    const updatedWorkouts = [...readStored<OfflineWorkout>('offlineWorkouts').filter(w => w.id !== workout.id), offlineWorkout];
    writeStored('offlineWorkouts', updatedWorkouts);

    return offlineWorkout;
  };

  // Supprimer une action en attente
  const removePendingAction = (actionId: string) => {
    writeStored('pendingWorkoutActions', readStored<PendingAction>('pendingWorkoutActions').filter(a => a.id !== actionId));
  };

  // Supprimer un entraînement hors ligne
  const removeOfflineWorkout = (workoutId: string, pendingSyncId?: string) => {
    writeStored('offlineWorkouts', readStored<OfflineWorkout>('offlineWorkouts').filter(w => w.id !== workoutId || (pendingSyncId && w.pendingSyncId !== pendingSyncId)));
  };

  // Nettoyer toutes les données hors ligne
  const clearOfflineData = () => {
    setPendingActions([]);
    setOfflineWorkouts([]);
    
    try {
      localStorage.removeItem('pendingWorkoutActions');
      localStorage.removeItem('offlineWorkouts');
      window.dispatchEvent(new Event(storageChanged));
    } catch (error) {
      console.error('Erreur lors du nettoyage des données hors ligne:', error);
    }
  };

  return {
    pendingActions,
    offlineWorkouts,
    savePendingAction,
    saveOfflineWorkout,
    removePendingAction,
    removeOfflineWorkout,
    clearOfflineData,
    hasPendingActions: pendingActions.length > 0,
    hasOfflineWorkouts: offlineWorkouts.length > 0,
  };
};
