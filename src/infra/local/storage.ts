import {
  clampGoalXpReward,
  DEFAULT_ATTRIBUTES,
  type Attribute,
  type DailyEvaluation,
  type DayCutoffHour,
  type DisciplineState,
  type ExercisePersonalRecord,
  type Goal,
  type GoalCompletion,
  type LocalBackupData,
  type LocalBackupPayload,
  type RunLog,
  type UserProfile,
  type WorkoutEntry,
  type WorkoutSession,
  type XpEvent,
} from '../../core';

export const STORAGE_USERS_KEY = 'statforge:v1:auth:users';
export const STORAGE_SESSION_KEY = 'statforge:v1:auth:session';

export function getUserDataKey(userId: string): string {
  return `statforge:v1:user:${userId}:data`;
}

export interface LocalUserRecord extends UserProfile {
  passwordHash: string;
}

export interface LocalSessionRecord {
  userId: string;
  accessToken: string;
}

export interface LocalUserData extends LocalBackupData {
  attributes: Attribute[];
  goals: Goal[];
  completions: GoalCompletion[];
  disciplineState: DisciplineState;
  evaluations: DailyEvaluation[];
  xpEvents: XpEvent[];
  workoutSessions: WorkoutSession[];
  workoutEntries: WorkoutEntry[];
  runLogs: RunLog[];
  exercisePRs: ExercisePersonalRecord[];
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function hashLocalPassword(password: string): string {
  let h1 = 0xdeadbeef ^ password.length;
  let h2 = 0x41c6ce57 ^ password.length;
  for (let i = 0; i < password.length; i += 1) {
    const ch = password.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `local:${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function normalizeUserRecord(record: Partial<LocalUserRecord> & { id: string; email: string }): LocalUserRecord {
  const cutoff = record.dayCutoffHour;
  const safeCutoff: DayCutoffHour =
    cutoff === 1 || cutoff === 2 || cutoff === 3 || cutoff === 4 ? cutoff : 0;
  const safeMinKm =
    typeof record.runningMinKm === 'number' && Number.isFinite(record.runningMinKm) && record.runningMinKm > 0
      ? record.runningMinKm
      : 3.0;
  const nowIso = new Date().toISOString();
  return {
    id: record.id,
    email: record.email,
    displayName: record.displayName ?? record.email.split('@')[0] ?? 'Jogador',
    isDemo: Boolean(record.isDemo),
    dayCutoffHour: safeCutoff,
    runningMinKm: safeMinKm,
    passwordHash: record.passwordHash ?? '',
    createdAt: record.createdAt ?? nowIso,
    updatedAt: record.updatedAt ?? nowIso,
  };
}

export function readLocalUsers(): LocalUserRecord[] {
  const raw = readJson<LocalUserRecord[]>(STORAGE_USERS_KEY, []);
  return raw.map((u) => normalizeUserRecord(u));
}

export function writeLocalUsers(users: LocalUserRecord[]): void {
  writeJson(STORAGE_USERS_KEY, users);
}

export function readLocalSession(): LocalSessionRecord | null {
  return readJson<LocalSessionRecord | null>(STORAGE_SESSION_KEY, null);
}

export function writeLocalSession(session: LocalSessionRecord | null): void {
  if (session === null) {
    window.localStorage.removeItem(STORAGE_SESSION_KEY);
  } else {
    writeJson(STORAGE_SESSION_KEY, session);
  }
}

export function createInitialUserData(userId: string, nowIso = new Date().toISOString()): LocalUserData {
  const attributes: Attribute[] = DEFAULT_ATTRIBUTES.map((def) => ({
    id: generateId(),
    userId,
    slug: def.slug,
    name: def.name,
    kind: def.kind,
    colorHex: def.colorHex,
    icon: def.icon,
    totalXp: 0,
    level: 1,
    sortOrder: def.sortOrder,
    isActive: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  const disciplineState: DisciplineState = {
    userId,
    currentStreak: 0,
    bestStreak: 0,
    bonusPercent: 0,
    streakShields: 0,
    lastWeeklyBalanceAwardWeek: null,
    lastEvaluatedDate: null,
    simulatedDate: null,
    updatedAt: nowIso,
  };

  return {
    attributes,
    goals: [],
    completions: [],
    disciplineState,
    evaluations: [],
    xpEvents: [],
    workoutSessions: [],
    workoutEntries: [],
    runLogs: [],
    exercisePRs: [],
  };
}

function migrateUserData(userId: string, raw: Partial<LocalUserData>): LocalUserData {
  const fallback = createInitialUserData(userId);
  const rawDisc = raw.disciplineState ?? fallback.disciplineState;
  const disciplineState: DisciplineState = {
    userId,
    currentStreak: Math.max(0, rawDisc.currentStreak ?? 0),
    bestStreak: Math.max(rawDisc.currentStreak ?? 0, rawDisc.bestStreak ?? 0),
    bonusPercent: Math.min(50, Math.max(0, rawDisc.bonusPercent ?? 0)),
    streakShields: Math.min(2, Math.max(0, rawDisc.streakShields ?? 0)),
    lastWeeklyBalanceAwardWeek: rawDisc.lastWeeklyBalanceAwardWeek ?? null,
    lastEvaluatedDate: rawDisc.lastEvaluatedDate ?? null,
    simulatedDate: rawDisc.simulatedDate ?? null,
    updatedAt: rawDisc.updatedAt ?? new Date().toISOString(),
  };

  const evaluations: DailyEvaluation[] = (raw.evaluations ?? []).map((ev) => ({
    ...ev,
    shieldUsed: Boolean(ev.shieldUsed),
    attributePenalties: Array.isArray(ev.attributePenalties) ? ev.attributePenalties : [],
  }));

  const goals: Goal[] = Array.isArray(raw.goals)
    ? raw.goals.map((g) => ({
        ...g,
        xpReward: clampGoalXpReward(g.xpReward),
      }))
    : [];

  return {
    attributes: Array.isArray(raw.attributes) && raw.attributes.length > 0 ? raw.attributes : fallback.attributes,
    goals,
    completions: Array.isArray(raw.completions) ? raw.completions : [],
    disciplineState,
    evaluations,
    xpEvents: Array.isArray(raw.xpEvents) ? raw.xpEvents : [],
    workoutSessions: Array.isArray(raw.workoutSessions) ? raw.workoutSessions : [],
    workoutEntries: Array.isArray(raw.workoutEntries) ? raw.workoutEntries : [],
    runLogs: Array.isArray(raw.runLogs) ? raw.runLogs : [],
    exercisePRs: Array.isArray(raw.exercisePRs) ? raw.exercisePRs : [],
  };
}

export function hasLocalUserData(userId: string): boolean {
  return window.localStorage.getItem(getUserDataKey(userId)) !== null;
}

export function deleteLocalUserData(userId: string): void {
  window.localStorage.removeItem(getUserDataKey(userId));
}

export function readLocalUserData(userId: string): LocalUserData {
  const key = getUserDataKey(userId);
  const existing = readJson<Partial<LocalUserData> | null>(key, null);
  if (existing) {
    return migrateUserData(userId, existing);
  }
  const initialized = createInitialUserData(userId);
  writeJson(key, initialized);
  return initialized;
}

export function writeLocalUserData(userId: string, data: LocalUserData): void {
  writeJson(getUserDataKey(userId), data);
}

export function exportLocalUserBackup(userId: string): LocalBackupPayload {
  const users = readLocalUsers();
  const user = users.find((u) => u.id === userId);
  const data = readLocalUserData(userId);
  return {
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    preferences: {
      dayCutoffHour: user?.dayCutoffHour ?? 0,
      runningMinKm: user?.runningMinKm ?? 3.0,
    },
    data,
  };
}

export function importLocalUserBackup(userId: string, rawPayload: unknown): void {
  if (!rawPayload || typeof rawPayload !== 'object') {
    throw new Error('Arquivo de backup inválido.');
  }
  const candidate = rawPayload as Partial<LocalBackupPayload>;
  if (candidate.schemaVersion !== 2 || !candidate.data || typeof candidate.data !== 'object') {
    throw new Error('Versão ou estrutura de backup não suportada (esperado schemaVersion: 2).');
  }

  const migrated = migrateUserData(userId, candidate.data);

  // Rebind every record strictly to the currently signed-in userId
  const rebound: LocalUserData = {
    attributes: migrated.attributes.map((a) => ({ ...a, userId })),
    goals: migrated.goals.map((g) => ({ ...g, userId })),
    completions: migrated.completions.map((c) => ({ ...c, userId })),
    disciplineState: { ...migrated.disciplineState, userId },
    evaluations: migrated.evaluations.map((e) => ({ ...e, userId })),
    xpEvents: migrated.xpEvents.map((e) => ({ ...e, userId })),
    workoutSessions: migrated.workoutSessions.map((s) => ({ ...s, userId })),
    workoutEntries: migrated.workoutEntries.map((e) => ({ ...e, userId })),
    runLogs: migrated.runLogs.map((r) => ({ ...r, userId })),
    exercisePRs: migrated.exercisePRs.map((p) => ({ ...p, userId })),
  };

  writeLocalUserData(userId, rebound);

  if (candidate.preferences) {
    const users = readLocalUsers();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx !== -1) {
      const cutoff = candidate.preferences.dayCutoffHour;
      const safeCutoff: DayCutoffHour =
        cutoff === 1 || cutoff === 2 || cutoff === 3 || cutoff === 4 ? cutoff : 0;
      const safeMinKm =
        typeof candidate.preferences.runningMinKm === 'number' &&
        Number.isFinite(candidate.preferences.runningMinKm) &&
        candidate.preferences.runningMinKm > 0
          ? candidate.preferences.runningMinKm
          : users[idx].runningMinKm;
      users[idx] = {
        ...users[idx],
        dayCutoffHour: safeCutoff,
        runningMinKm: safeMinKm,
        updatedAt: new Date().toISOString(),
      };
      writeLocalUsers(users);
    }
  }
}
