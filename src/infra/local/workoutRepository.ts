import {
  normalizeExerciseKey,
  type CreateWorkoutEntryInput,
  type CreateWorkoutSessionInput,
  type ExerciseMode,
  type ExercisePersonalRecord,
  type UpdateWorkoutSessionInput,
  type UpsertExercisePRInput,
  type WorkoutEntry,
  type WorkoutRepository,
  type WorkoutSession,
  type WorkoutSessionWithEntries,
} from '../../core';
import { generateId, readLocalUserData, writeLocalUserData } from './storage';

export class LocalWorkoutRepository implements WorkoutRepository {
  async listSessions(userId: string, limit?: number): Promise<WorkoutSessionWithEntries[]> {
    const data = readLocalUserData(userId);
    const sorted = [...data.workoutSessions].sort((a, b) => {
      if (b.sessionDate !== a.sessionDate) return b.sessionDate.localeCompare(a.sessionDate);
      return b.createdAt.localeCompare(a.createdAt);
    });
    const slice = limit ? sorted.slice(0, limit) : sorted;
    return slice.map((session) => ({
      ...session,
      entries: data.workoutEntries
        .filter((e) => e.sessionId === session.id)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    }));
  }

  async createSession(
    userId: string,
    input: CreateWorkoutSessionInput,
  ): Promise<WorkoutSessionWithEntries> {
    const data = readLocalUserData(userId);
    const nowIso = new Date().toISOString();
    const session: WorkoutSession = {
      id: generateId(),
      userId,
      sessionDate: input.sessionDate,
      title: input.title,
      notes: input.notes ?? null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const entries: WorkoutEntry[] = input.entries.map((entry, idx) => ({
      id: generateId(),
      userId,
      sessionId: session.id,
      exerciseName: entry.exerciseName,
      mode: entry.mode,
      sets: entry.sets,
      reps: entry.reps,
      weightKg: entry.mode === 'weight' ? entry.weightKg ?? null : null,
      notes: entry.notes ?? null,
      sortOrder: entry.sortOrder ?? idx,
      createdAt: nowIso,
    }));

    writeLocalUserData(userId, {
      ...data,
      workoutSessions: [session, ...data.workoutSessions],
      workoutEntries: [...data.workoutEntries, ...entries],
    });

    return { ...session, entries };
  }

  async updateSession(
    userId: string,
    sessionId: string,
    input: UpdateWorkoutSessionInput,
  ): Promise<WorkoutSessionWithEntries> {
    const data = readLocalUserData(userId);
    const idx = data.workoutSessions.findIndex((s) => s.id === sessionId);
    if (idx === -1) {
      throw new Error('Sessão de treino não encontrada.');
    }
    const existing = data.workoutSessions[idx];
    const nowIso = new Date().toISOString();
    const updatedSession: WorkoutSession = {
      ...existing,
      sessionDate: input.sessionDate,
      title: input.title,
      notes: input.notes ?? null,
      updatedAt: nowIso,
    };

    const newEntries: WorkoutEntry[] = input.entries.map((entry, i) => ({
      id: generateId(),
      userId,
      sessionId,
      exerciseName: entry.exerciseName,
      mode: entry.mode,
      sets: entry.sets,
      reps: entry.reps,
      weightKg: entry.mode === 'weight' ? entry.weightKg ?? null : null,
      notes: entry.notes ?? null,
      sortOrder: entry.sortOrder ?? i,
      createdAt: nowIso,
    }));

    const nextSessions = [...data.workoutSessions];
    nextSessions[idx] = updatedSession;
    const otherEntries = data.workoutEntries.filter((e) => e.sessionId !== sessionId);

    writeLocalUserData(userId, {
      ...data,
      workoutSessions: nextSessions,
      workoutEntries: [...otherEntries, ...newEntries],
    });

    return { ...updatedSession, entries: newEntries };
  }

  async deleteSession(userId: string, sessionId: string): Promise<void> {
    const data = readLocalUserData(userId);
    writeLocalUserData(userId, {
      ...data,
      workoutSessions: data.workoutSessions.filter((s) => s.id !== sessionId),
      workoutEntries: data.workoutEntries.filter((e) => e.sessionId !== sessionId),
    });
  }

  async addEntry(
    userId: string,
    sessionId: string,
    input: CreateWorkoutEntryInput,
  ): Promise<WorkoutEntry> {
    const data = readLocalUserData(userId);
    const existingCount = data.workoutEntries.filter((e) => e.sessionId === sessionId).length;
    const entry: WorkoutEntry = {
      id: generateId(),
      userId,
      sessionId,
      exerciseName: input.exerciseName,
      mode: input.mode,
      sets: input.sets,
      reps: input.reps,
      weightKg: input.mode === 'weight' ? input.weightKg ?? null : null,
      notes: input.notes ?? null,
      sortOrder: input.sortOrder ?? existingCount,
      createdAt: new Date().toISOString(),
    };
    writeLocalUserData(userId, {
      ...data,
      workoutEntries: [...data.workoutEntries, entry],
    });
    return entry;
  }

  async deleteEntry(userId: string, entryId: string): Promise<void> {
    const data = readLocalUserData(userId);
    writeLocalUserData(userId, {
      ...data,
      workoutEntries: data.workoutEntries.filter((e) => e.id !== entryId),
    });
  }

  async listExercisePRs(userId: string): Promise<ExercisePersonalRecord[]> {
    const data = readLocalUserData(userId);
    return [...(data.exercisePRs ?? [])].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
  }

  async upsertExercisePR(
    userId: string,
    input: UpsertExercisePRInput,
  ): Promise<ExercisePersonalRecord> {
    const data = readLocalUserData(userId);
    const exerciseKey = normalizeExerciseKey(input.exerciseName);
    const nowIso = new Date().toISOString();
    const existingIdx = data.exercisePRs.findIndex(
      (p) => p.exerciseKey === exerciseKey && p.mode === input.mode,
    );

    const record: ExercisePersonalRecord = {
      id: existingIdx !== -1 ? data.exercisePRs[existingIdx].id : generateId(),
      userId,
      exerciseKey,
      exerciseName: input.exerciseName,
      mode: input.mode,
      prValue: input.prValue,
      prReps: input.mode === 'weight' ? input.prReps ?? null : null,
      achievedDate: input.achievedDate ?? null,
      notes: input.notes ?? null,
      updatedAt: nowIso,
    };

    const nextPRs = [...data.exercisePRs];
    if (existingIdx !== -1) {
      nextPRs[existingIdx] = record;
    } else {
      nextPRs.push(record);
    }

    writeLocalUserData(userId, {
      ...data,
      exercisePRs: nextPRs,
    });
    return record;
  }

  async deleteExercisePR(
    userId: string,
    exerciseKey: string,
    mode: ExerciseMode,
  ): Promise<void> {
    const data = readLocalUserData(userId);
    writeLocalUserData(userId, {
      ...data,
      exercisePRs: data.exercisePRs.filter(
        (p) => !(p.exerciseKey === exerciseKey && p.mode === mode),
      ),
    });
  }
}
