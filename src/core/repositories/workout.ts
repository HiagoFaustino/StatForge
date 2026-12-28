import type { DateKey } from '../entities/user';
import type {
  ExerciseMode,
  ExercisePersonalRecord,
  UpsertExercisePRInput,
  WorkoutEntry,
  WorkoutSessionWithEntries,
} from '../entities/workout';

export interface CreateWorkoutEntryInput {
  exerciseName: string;
  mode: ExerciseMode;
  sets: number;
  reps: number;
  weightKg?: number | null;
  notes?: string | null;
  sortOrder?: number;
}

export interface CreateWorkoutSessionInput {
  sessionDate: DateKey;
  title: string;
  notes?: string | null;
  entries: CreateWorkoutEntryInput[];
}

export interface UpdateWorkoutSessionInput {
  sessionDate: DateKey;
  title: string;
  notes?: string | null;
  entries: CreateWorkoutEntryInput[];
}

export interface WorkoutRepository {
  listSessions(userId: string, limit?: number): Promise<WorkoutSessionWithEntries[]>;
  createSession(
    userId: string,
    input: CreateWorkoutSessionInput,
  ): Promise<WorkoutSessionWithEntries>;
  updateSession(
    userId: string,
    sessionId: string,
    input: UpdateWorkoutSessionInput,
  ): Promise<WorkoutSessionWithEntries>;
  deleteSession(userId: string, sessionId: string): Promise<void>;
  addEntry(
    userId: string,
    sessionId: string,
    input: CreateWorkoutEntryInput,
  ): Promise<WorkoutEntry>;
  deleteEntry(userId: string, entryId: string): Promise<void>;

  listExercisePRs(userId: string): Promise<ExercisePersonalRecord[]>;
  upsertExercisePR(
    userId: string,
    input: UpsertExercisePRInput,
  ): Promise<ExercisePersonalRecord>;
  deleteExercisePR(
    userId: string,
    exerciseKey: string,
    mode: ExerciseMode,
  ): Promise<void>;
}
