import type { Attribute } from './attribute';
import type { DailyEvaluation, DisciplineState } from './discipline';
import type { Goal, GoalCompletion } from './goal';
import type { XpEvent } from './history';
import type { RunLog } from './run';
import type { DayCutoffHour } from './user';
import type {
  ExercisePersonalRecord,
  WorkoutEntry,
  WorkoutSession,
} from './workout';

export interface LocalBackupData {
  attributes: Attribute[];
  goals: Goal[];
  completions: GoalCompletion[];
  disciplineState: DisciplineState;
  evaluations: DailyEvaluation[];
  xpEvents: XpEvent[];
  workoutSessions: WorkoutSession[];
  workoutEntries: WorkoutEntry[];
  runLogs: RunLog[];
  exercisePRs?: ExercisePersonalRecord[];
}

export interface LocalBackupPayload {
  schemaVersion: 2;
  exportedAt: string;
  preferences: {
    dayCutoffHour: DayCutoffHour;
    runningMinKm: number;
  };
  data: LocalBackupData;
}
