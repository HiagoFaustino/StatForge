import {
  addDays,
  calculateLevelProgress,
  calculatePaceSecPerKm,
  DEFAULT_ATTRIBUTES,
  type Attribute,
  type DailyEvaluation,
  type DisciplineState,
  type Goal,
  type RunLog,
  type WorkoutEntry,
  type WorkoutSession,
  type XpEvent,
} from '../../core';
import {
  deleteLocalUserData,
  hashLocalPassword,
  hasLocalUserData,
  writeLocalUserData,
  type LocalUserData,
  type LocalUserRecord,
} from './storage';

export const DEMO_USER_ID = 'demo-user-local';
export const DEMO_USER_EMAIL = 'demo@statforge.app';
export const DEMO_USER_NAME = 'Explorador Demo';

function getLocalTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDemoUserRecord(): LocalUserRecord {
  const nowIso = new Date().toISOString();
  return {
    id: DEMO_USER_ID,
    email: DEMO_USER_EMAIL,
    displayName: DEMO_USER_NAME,
    isDemo: true,
    dayCutoffHour: 0,
    runningMinKm: 3.0,
    passwordHash: hashLocalPassword('demo-statforge'),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function buildDemoSeedData(): LocalUserData {
  const nowIso = new Date().toISOString();
  const today = getLocalTodayKey();
  const yesterday = addDays(today, -1);
  const twoDaysAgo = addDays(today, -2);
  const threeDaysAgo = addDays(today, -3);
  const fourDaysAgo = addDays(today, -4);
  const fiveDaysAgo = addDays(today, -5);

  const xpMap: Record<string, number> = {
    forca: 120,
    inteligencia: 80,
    energia: 60,
    disciplina: 60,
  };

  const attributes: Attribute[] = DEFAULT_ATTRIBUTES.map((def) => {
    const totalXp = xpMap[def.slug] ?? 0;
    const progress = calculateLevelProgress(totalXp);
    return {
      id: `demo-attr-${def.slug}`,
      userId: DEMO_USER_ID,
      slug: def.slug,
      name: def.name,
      kind: def.kind,
      colorHex: def.colorHex,
      icon: def.icon,
      totalXp: progress.totalXp,
      level: progress.level,
      sortOrder: def.sortOrder,
      isActive: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  });

  const goals: Goal[] = [
    {
      id: 'demo-goal-forca',
      userId: DEMO_USER_ID,
      attributeId: 'demo-attr-forca',
      title: 'Treino físico diário (20 min)',
      description: 'Meta diária para manter Força protegida (check-in manual).',
      xpReward: 30,
      scheduledDays: [0, 1, 2, 3, 4, 5, 6],
      startDate: twoDaysAgo,
      isActive: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-goal-inteligencia',
      userId: DEMO_USER_ID,
      attributeId: 'demo-attr-inteligencia',
      title: 'Estudar / ler 30 minutos',
      description: 'Foco profundo sem distrações.',
      xpReward: 25,
      scheduledDays: [0, 1, 2, 3, 4, 5, 6],
      startDate: twoDaysAgo,
      isActive: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-goal-energia',
      userId: DEMO_USER_ID,
      attributeId: 'demo-attr-energia',
      title: 'Caminhada ativa + hidratação 2L',
      description: 'Base diária de energia e recuperação.',
      xpReward: 20,
      scheduledDays: [0, 1, 2, 3, 4, 5, 6],
      startDate: twoDaysAgo,
      isActive: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const disciplineState: DisciplineState = {
    userId: DEMO_USER_ID,
    currentStreak: 2,
    bestStreak: 2,
    bonusPercent: 0,
    streakShields: 0,
    lastWeeklyBalanceAwardWeek: null,
    lastEvaluatedDate: yesterday,
    simulatedDate: null,
    updatedAt: nowIso,
  };

  const evaluations: DailyEvaluation[] = [
    {
      id: 'demo-eval-2',
      userId: DEMO_USER_ID,
      evaluationDate: yesterday,
      status: 'completed',
      scheduledGoalsCount: 3,
      completedGoalsCount: 3,
      streakBefore: 1,
      streakAfter: 2,
      bonusPercentAfter: 0,
      disciplineXpDelta: 30,
      shieldUsed: false,
      attributePenalties: [],
      evaluatedAt: `${yesterday}T23:55:00.000Z`,
    },
    {
      id: 'demo-eval-1',
      userId: DEMO_USER_ID,
      evaluationDate: twoDaysAgo,
      status: 'completed',
      scheduledGoalsCount: 3,
      completedGoalsCount: 3,
      streakBefore: 0,
      streakAfter: 1,
      bonusPercentAfter: 0,
      disciplineXpDelta: 30,
      shieldUsed: false,
      attributePenalties: [],
      evaluatedAt: `${twoDaysAgo}T23:55:00.000Z`,
    },
  ];

  const xpEvents: XpEvent[] = [
    {
      id: 'demo-ev-6',
      userId: DEMO_USER_ID,
      attributeId: 'demo-attr-disciplina',
      source: 'discipline_daily_success',
      sourceId: 'demo-eval-2',
      baseXp: 30,
      bonusPercent: 0,
      deltaXp: 30,
      totalXpAfter: 60,
      levelBefore: 1,
      levelAfter: 1,
      eventDate: yesterday,
      note: 'Dia cumprido (3/3) • Streak 2d',
      createdAt: `${yesterday}T23:55:00.000Z`,
    },
    {
      id: 'demo-ev-5',
      userId: DEMO_USER_ID,
      attributeId: 'demo-attr-forca',
      source: 'goal_completion',
      sourceId: null,
      baseXp: 30,
      bonusPercent: 0,
      deltaXp: 30,
      totalXpAfter: 120,
      levelBefore: 1,
      levelAfter: 2,
      eventDate: yesterday,
      note: 'Meta concluída: Treino físico diário (20 min)',
      createdAt: `${yesterday}T19:00:00.000Z`,
    },
    {
      id: 'demo-ev-4',
      userId: DEMO_USER_ID,
      attributeId: 'demo-attr-inteligencia',
      source: 'goal_completion',
      sourceId: null,
      baseXp: 25,
      bonusPercent: 0,
      deltaXp: 25,
      totalXpAfter: 80,
      levelBefore: 1,
      levelAfter: 1,
      eventDate: yesterday,
      note: 'Meta concluída: Estudar / ler 30 minutos',
      createdAt: `${yesterday}T16:30:00.000Z`,
    },
    {
      id: 'demo-ev-3',
      userId: DEMO_USER_ID,
      attributeId: 'demo-attr-energia',
      source: 'goal_completion',
      sourceId: null,
      baseXp: 20,
      bonusPercent: 0,
      deltaXp: 20,
      totalXpAfter: 60,
      levelBefore: 1,
      levelAfter: 1,
      eventDate: yesterday,
      note: 'Meta concluída: Caminhada ativa + hidratação 2L',
      createdAt: `${yesterday}T10:15:00.000Z`,
    },
    {
      id: 'demo-ev-2',
      userId: DEMO_USER_ID,
      attributeId: 'demo-attr-disciplina',
      source: 'discipline_daily_success',
      sourceId: 'demo-eval-1',
      baseXp: 30,
      bonusPercent: 0,
      deltaXp: 30,
      totalXpAfter: 30,
      levelBefore: 1,
      levelAfter: 1,
      eventDate: twoDaysAgo,
      note: 'Dia cumprido (3/3) • Streak 1d',
      createdAt: `${twoDaysAgo}T23:55:00.000Z`,
    },
    {
      id: 'demo-ev-1',
      userId: DEMO_USER_ID,
      attributeId: 'demo-attr-forca',
      source: 'goal_completion',
      sourceId: null,
      baseXp: 90,
      bonusPercent: 0,
      deltaXp: 90,
      totalXpAfter: 90,
      levelBefore: 1,
      levelAfter: 1,
      eventDate: threeDaysAgo,
      note: 'Progresso inicial da Conta Demo',
      createdAt: `${threeDaysAgo}T18:00:00.000Z`,
    },
  ];

  // Independent Marco 2 Demo data: Academia (kg + reps) & Corrida
  const workoutSessions: WorkoutSession[] = [
    {
      id: 'demo-ws-2',
      userId: DEMO_USER_ID,
      sessionDate: yesterday,
      title: 'Treino A — Superior (Demo)',
      notes: 'Boa progressão no supino e nas flexões.',
      createdAt: `${yesterday}T18:30:00.000Z`,
      updatedAt: `${yesterday}T18:30:00.000Z`,
    },
    {
      id: 'demo-ws-1',
      userId: DEMO_USER_ID,
      sessionDate: fourDaysAgo,
      title: 'Treino A — Superior (Demo)',
      notes: 'Base inicial de carga.',
      createdAt: `${fourDaysAgo}T18:30:00.000Z`,
      updatedAt: `${fourDaysAgo}T18:30:00.000Z`,
    },
  ];

  const workoutEntries: WorkoutEntry[] = [
    {
      id: 'demo-we-3',
      userId: DEMO_USER_ID,
      sessionId: 'demo-ws-2',
      exerciseName: 'Supino Reto',
      mode: 'weight',
      sets: 3,
      reps: 10,
      weightKg: 80,
      notes: null,
      sortOrder: 0,
      createdAt: `${yesterday}T18:31:00.000Z`,
    },
    {
      id: 'demo-we-4',
      userId: DEMO_USER_ID,
      sessionId: 'demo-ws-2',
      exerciseName: 'Flexão de Braço',
      mode: 'reps',
      sets: 3,
      reps: 25,
      weightKg: null,
      notes: null,
      sortOrder: 1,
      createdAt: `${yesterday}T18:32:00.000Z`,
    },
    {
      id: 'demo-we-1',
      userId: DEMO_USER_ID,
      sessionId: 'demo-ws-1',
      exerciseName: 'Supino Reto',
      mode: 'weight',
      sets: 3,
      reps: 10,
      weightKg: 75,
      notes: null,
      sortOrder: 0,
      createdAt: `${fourDaysAgo}T18:31:00.000Z`,
    },
    {
      id: 'demo-we-2',
      userId: DEMO_USER_ID,
      sessionId: 'demo-ws-1',
      exerciseName: 'Flexão de Braço',
      mode: 'reps',
      sets: 3,
      reps: 20,
      weightKg: null,
      notes: null,
      sortOrder: 1,
      createdAt: `${fourDaysAgo}T18:32:00.000Z`,
    },
  ];

  const runLogs: RunLog[] = [
    {
      id: 'demo-run-3',
      userId: DEMO_USER_ID,
      runDate: yesterday,
      distanceKm: 5.0,
      durationMinutes: 27,
      paceSecPerKm: calculatePaceSecPerKm(5.0, 27),
      minTargetKmSnapshot: 3.0,
      metMinTarget: true,
      notes: 'Corrida leve no parque.',
      createdAt: `${yesterday}T07:30:00.000Z`,
      updatedAt: `${yesterday}T07:30:00.000Z`,
    },
    {
      id: 'demo-run-2',
      userId: DEMO_USER_ID,
      runDate: threeDaysAgo,
      distanceKm: 4.2,
      durationMinutes: 24,
      paceSecPerKm: calculatePaceSecPerKm(4.2, 24),
      minTargetKmSnapshot: 3.0,
      metMinTarget: true,
      notes: 'Ritmo constante.',
      createdAt: `${threeDaysAgo}T07:30:00.000Z`,
      updatedAt: `${threeDaysAgo}T07:30:00.000Z`,
    },
    {
      id: 'demo-run-1',
      userId: DEMO_USER_ID,
      runDate: fiveDaysAgo,
      distanceKm: 2.6,
      durationMinutes: 16,
      paceSecPerKm: calculatePaceSecPerKm(2.6, 16),
      minTargetKmSnapshot: 3.0,
      metMinTarget: false,
      notes: 'Retomada curta.',
      createdAt: `${fiveDaysAgo}T07:30:00.000Z`,
      updatedAt: `${fiveDaysAgo}T07:30:00.000Z`,
    },
  ];

  return {
    attributes,
    goals,
    completions: [],
    disciplineState,
    evaluations,
    xpEvents,
    workoutSessions,
    workoutEntries,
    runLogs,
    exercisePRs: [],
  };
}

export function ensureDemoSeeded(): void {
  if (hasLocalUserData(DEMO_USER_ID)) {
    return;
  }
  writeLocalUserData(DEMO_USER_ID, buildDemoSeedData());
}

export function resetDemoSeed(): void {
  deleteLocalUserData(DEMO_USER_ID);
  writeLocalUserData(DEMO_USER_ID, buildDemoSeedData());
}
