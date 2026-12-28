import { describe, expect, it } from 'vitest';
import type { ExercisePersonalRecord, WorkoutSessionWithEntries } from '../entities';
import {
  buildExerciseEvolutionTable,
  buildStrengthRecentStat,
  calculateWorkoutEntryVolume,
} from '../rules/workout';

describe('workout evolution rules (independent module)', () => {
  it('computes volume for weight (kg) and bodyweight (reps) modes', () => {
    expect(
      calculateWorkoutEntryVolume({ mode: 'weight', sets: 3, reps: 10, weightKg: 80 }),
    ).toBe(2400);
    expect(
      calculateWorkoutEntryVolume({ mode: 'reps', sets: 4, reps: 25, weightKg: null }),
    ).toBe(100);
  });

  it('builds evolution table with delta and PR for weight and bodyweight exercises', () => {
    const sessions: WorkoutSessionWithEntries[] = [
      {
        id: 's2',
        userId: 'u1',
        sessionDate: '2026-12-28',
        title: 'Superior B',
        notes: null,
        createdAt: '2026-12-28T10:00:00Z',
        updatedAt: '2026-12-28T10:00:00Z',
        entries: [
          {
            id: 'e3',
            userId: 'u1',
            sessionId: 's2',
            exerciseName: 'Supino Reto',
            mode: 'weight',
            sets: 3,
            reps: 10,
            weightKg: 80,
            notes: null,
            sortOrder: 0,
            createdAt: '2026-12-28T10:00:00Z',
          },
          {
            id: 'e4',
            userId: 'u1',
            sessionId: 's2',
            exerciseName: 'Flexão de Braço',
            mode: 'reps',
            sets: 3,
            reps: 25,
            weightKg: null,
            notes: null,
            sortOrder: 1,
            createdAt: '2026-12-28T10:01:00Z',
          },
        ],
      },
      {
        id: 's1',
        userId: 'u1',
        sessionDate: '2026-12-24',
        title: 'Superior A',
        notes: null,
        createdAt: '2026-12-24T10:00:00Z',
        updatedAt: '2026-12-24T10:00:00Z',
        entries: [
          {
            id: 'e1',
            userId: 'u1',
            sessionId: 's1',
            exerciseName: 'supino reto',
            mode: 'weight',
            sets: 3,
            reps: 10,
            weightKg: 75,
            notes: null,
            sortOrder: 0,
            createdAt: '2026-12-24T10:00:00Z',
          },
          {
            id: 'e2',
            userId: 'u1',
            sessionId: 's1',
            exerciseName: 'Flexão de Braço',
            mode: 'reps',
            sets: 3,
            reps: 20,
            weightKg: null,
            notes: null,
            sortOrder: 1,
            createdAt: '2026-12-24T10:01:00Z',
          },
        ],
      },
    ];

    const table = buildExerciseEvolutionTable(sessions);
    expect(table).toHaveLength(2);

    const bench = table.find((r) => r.mode === 'weight');
    expect(bench).toMatchObject({
      lastValue: 80,
      previousValue: 75,
      deltaValue: 5,
      personalRecord: 80,
      isLatestPR: true,
      lastVolume: 2400,
    });

    const pushup = table.find((r) => r.mode === 'reps');
    expect(pushup).toMatchObject({
      lastValue: 25,
      previousValue: 20,
      deltaValue: 5,
      personalRecord: 25,
      lastVolume: 75,
    });

    expect(buildStrengthRecentStat(sessions)).toBe('Supino Reto 80 kg · PR');
  });

  it('merges manual PRs properly (manual wins if >= session max, session wins if higher)', () => {
    const sessions: WorkoutSessionWithEntries[] = [
      {
        id: 's1',
        userId: 'u1',
        sessionDate: '2026-12-28',
        title: 'Superior',
        notes: null,
        createdAt: '2026-12-28T10:00:00Z',
        updatedAt: '2026-12-28T10:00:00Z',
        entries: [
          {
            id: 'e1',
            userId: 'u1',
            sessionId: 's1',
            exerciseName: 'Supino Reto',
            mode: 'weight',
            sets: 3,
            reps: 10,
            weightKg: 80,
            notes: null,
            sortOrder: 0,
            createdAt: '2026-12-28T10:00:00Z',
          },
          {
            id: 'e2',
            userId: 'u1',
            sessionId: 's1',
            exerciseName: 'Flexão',
            mode: 'reps',
            sets: 3,
            reps: 25,
            weightKg: null,
            notes: null,
            sortOrder: 1,
            createdAt: '2026-12-28T10:01:00Z',
          },
        ],
      },
    ];

    const manualPRs: ExercisePersonalRecord[] = [
      {
        id: 'pr1',
        userId: 'u1',
        exerciseKey: 'supino reto',
        exerciseName: 'Supino Reto',
        mode: 'weight',
        prValue: 100,
        prReps: 3,
        achievedDate: '2026-12-20',
        notes: null,
        updatedAt: '2026-12-28T12:00:00Z',
      },
      {
        id: 'pr2',
        userId: 'u1',
        exerciseKey: 'flexão',
        exerciseName: 'Flexão',
        mode: 'reps',
        prValue: 20, // lower than session 25 -> session max wins!
        prReps: null,
        achievedDate: null,
        notes: null,
        updatedAt: '2026-12-28T12:00:00Z',
      },
    ];

    const table = buildExerciseEvolutionTable(sessions, manualPRs);
    const bench = table.find((r) => r.mode === 'weight');
    expect(bench).toMatchObject({
      personalRecord: 100,
      personalRecordReps: 3,
      prSource: 'manual',
      isLatestPR: false,
    });

    const pushup = table.find((r) => r.mode === 'reps');
    expect(pushup).toMatchObject({
      personalRecord: 25,
      personalRecordReps: null,
      prSource: 'session',
      isLatestPR: true,
    });

    expect(buildStrengthRecentStat(sessions, manualPRs)).toBe('Supino Reto PR 100 kg');
  });
});
