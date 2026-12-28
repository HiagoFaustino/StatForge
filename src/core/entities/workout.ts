import type { DateKey } from './user';

export type ExerciseMode = 'weight' | 'reps';

export interface WorkoutSession {
  id: string;
  userId: string;
  sessionDate: DateKey;
  title: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorkoutEntry {
  id: string;
  userId: string;
  sessionId: string;
  exerciseName: string;
  mode: ExerciseMode;
  sets: number;
  reps: number;
  weightKg: number | null;
  notes: string | null;
  sortOrder: number;
  createdAt: string;
}

export interface WorkoutSessionWithEntries extends WorkoutSession {
  entries: WorkoutEntry[];
}

export type PrSource = 'manual' | 'session';

export interface ExercisePersonalRecord {
  id: string;
  userId: string;
  exerciseKey: string;
  exerciseName: string;
  mode: ExerciseMode;
  prValue: number;
  prReps: number | null;
  achievedDate: DateKey | null;
  notes: string | null;
  updatedAt: string;
}

export interface UpsertExercisePRInput {
  exerciseName: string;
  mode: ExerciseMode;
  prValue: number;
  prReps?: number | null;
  achievedDate?: DateKey | null;
  notes?: string | null;
}
