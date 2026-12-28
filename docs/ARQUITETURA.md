# Arquitetura — StatForge (Marco 1 + Marco 2)

> Especificação arquitetural oficial do **StatForge** (Marco 1 Core + Marco 2 **Academia/Treino & Corrida independentes** + **Evoluções Core aprovadas** em `IDEIAS_E_AJUSTES.txt`).
> Mantém `src/core/` 100% TypeScript puro (pronto para migração nativa para React Native / Expo), isolamento multiusuário estrito (Supabase RLS + Local fallback) e separação absoluta entre o sistema de gamificação (Metas/XP/Disciplina) e os diários organizacionais de Academia/Corrida.

---

## 1. Princípios Arquiteturais

1. **Núcleo 100% Portável (`src/core/`)**:
   - Entidades, regras matemáticas, contratos de repositório e serviços puros vivem em `src/core/` em **TypeScript puro**.
   - **Proibição absoluta em `src/core/`**: zero imports ou referências a `react`, `react-dom`, `window`, `document`, `localStorage`, `sessionStorage`, `navigator`, `import.meta`, `@supabase/supabase-js` ou APIs exclusivas de browser/Node.
2. **Inversão de Dependência (`AppDataProvider`)**:
   - UI (`src/ui/`) e serviços (`src/core/services/`) nunca acessam `localStorage` ou `supabase.from(...)` diretamente; toda persistência passa pelo `AppDataProvider`.
3. **Isolamento Multiusuário Estrito (`userId`)**:
   - **Supabase**: RLS habilitado com `auth.uid() = user_id` nas **11 tabelas de usuário** (`SELECT`, `INSERT`, `UPDATE`, `DELETE`).
   - **Local Fallback**: bucket particionado exclusivamente por `userId` (`statforge:v1:user:<userId>:data`).
4. **Regra de Ouro do Desacoplamento (Marco 2 — Academia & Corrida)**:
   - **Academia/Treino** e **Corrida** são **100% desvinculados** de Metas Diárias, XP, níveis e streak da Disciplina.
   - Registrar, editar ou excluir treinos ou corridas **NUNCA** altera `attributes.total_xp`, **NUNCA** cria `goal_completions`, **NUNCA** emite `xp_events` e **NUNCA** altera `discipline_states`.
   - O único compartilhamento visual permitido é o rodapé informativo **somente leitura** `recentStat` nos cards de **Força** (resumo de Academia) e **Energia** (resumo de Corrida), claramente rotulado como registro independente de organização.

---

## 2. Estrutura Modular de Pastas

```text
statforge/
├── docs/
│   ├── ARQUITETURA.md                # Este documento
│   └── DESIGN_SYSTEM.md              # Tokens, componentes e wireframes (UI/UX)
├── supabase/
│   └── schema.sql                    # DDL Postgres (10 tabelas), índices, RLS e trigger de onboarding
├── public/
│   └── icons/                        # Ícones PWA + statforge-logo.png ([F4-3])
├── src/
│   ├── main.tsx                      # Bootstrap React + registro PWA
│   ├── App.tsx                       # Composição do AppDataProvider + navegação principal
│   ├── core/                         # 100% TypeScript puro (ZERO DOM/React/browser)
│   │   ├── entities/
│   │   │   ├── index.ts
│   │   │   ├── user.ts               # UserProfile (dayCutoffHour, runningMinKm), Session, DayCutoffHour
│   │   │   ├── attribute.ts          # Attribute, AttributeKind, DEFAULT_ATTRIBUTES
│   │   │   ├── goal.ts               # Goal, GoalCompletion, DayOfWeek, DTOs
│   │   │   ├── discipline.ts         # DisciplineState (streakShields), DailyEvaluation, AttributePenaltyDetail
│   │   │   ├── history.ts            # XpEvent, XpEventSource
│   │   │   ├── workout.ts            # WorkoutSession, WorkoutEntry (weight|reps), ExercisePersonalRecord
│   │   │   ├── run.ts                # RunLog
│   │   │   └── backup.ts             # LocalBackupPayload (schemaVersion: 2)
│   │   ├── events/
│   │   │   └── feedback.ts           # [F3-1] FeedbackEvent, FeedbackEffectSink, noopFeedbackSink, coalescência
│   │   ├── rules/
│   │   │   ├── index.ts
│   │   │   ├── date.ts               # DateKey, getDayOfWeekFromDateKey, addDays, listDateKeysBetween, getIsoWeekKey
│   │   │   ├── xp.ts                 # Curva de XP, GOAL_XP_MIN/MAX (5..100), níveis, bônus %, penalidade Hardcore 30%
│   │   │   ├── discipline.ts         # Motor da Disciplina (streak, bônus %, escudo 14d, penalidade 30%, teto 3 quedas)
│   │   │   ├── rank.ts               # [F4-1] Nível Global do Personagem (XP total) + Rank Tático + Equilíbrio Semanal
│   │   │   ├── attributes.ts         # [F4-2] Slug único, limites MIN/MAX e validação de CRUD de atributos
│   │   │   ├── diamond.ts            # [F3-2/F4-2] Radar dinâmico de N eixos (3=triângulo, 4=diamante, 5=pentágono...)
│   │   │   ├── nextAction.ts         # Seletor da "Próxima Ação" + micro-estados de risco por atributo
│   │   │   ├── workout.ts            # Volume, PR (manual/sessão) e Tabela de Evolução de Academia + recentStat
│   │   │   └── run.ts                # Pace, meta mínima e Tabela de Evolução de Corrida + recentStat
│   │   ├── repositories/
│   │   │   ├── index.ts
│   │   │   ├── auth.ts               # AuthRepository (+ updateProfilePreferences, resetDemoAccount)
│   │   │   ├── stats.ts              # StatsRepository
│   │   │   ├── goals.ts              # GoalRepository (+ purgeFutureCompletions)
│   │   │   ├── discipline.ts         # DisciplineRepository (+ purgeFutureEvaluations)
│   │   │   ├── history.ts            # HistoryRepository (+ purgeFutureEvents)
│   │   │   ├── workout.ts            # WorkoutRepository (independente, + updateSession e PRs manuais)
│   │   │   ├── run.ts                # RunRepository (independente)
│   │   │   └── provider.ts           # AppDataProvider, DataMode, BackupCapableProvider
│   │   ├── services/
│   │   │   └── statforgeService.ts   # Casos de uso puros (+ FeedbackEffectSink opcional)
│   │   └── __tests__/
│   │       ├── date.test.ts
│   │       ├── xp.test.ts
│   │       ├── discipline.test.ts
│   │       ├── rank.test.ts
│   │       ├── workout.test.ts
│   │       ├── run.test.ts
│   │       └── feedback.test.ts      # Coalescência de eventos + normalização do diamante
│   ├── infra/
│   │   ├── index.ts                  # detectDataMode(), isTimeSimulatorFlagEnabled(), createAppDataProvider()
│   │   ├── audio/
│   │   │   └── systemSynth.ts        # [F3-1] Web Audio API singleton + preferências por dispositivo
│   │   ├── supabase/
│   │   │   ├── client.ts
│   │   │   ├── mappers.ts
│   │   │   ├── syncQueue.ts          # Fila offline leve (FIFO + retry no evento online)
│   │   │   ├── authRepository.ts
│   │   │   ├── statsRepository.ts
│   │   │   ├── goalRepository.ts
│   │   │   ├── disciplineRepository.ts
│   │   │   ├── historyRepository.ts
│   │   │   ├── workoutRepository.ts
│   │   │   ├── runRepository.ts
│   │   │   └── provider.ts
│   │   └── local/
│   │       ├── storage.ts            # Persistência isolada por userId + export/import backup JSON
│   │       ├── seedDemo.ts           # Seed idempotente da Demo (+ treinos kg/flexões e corridas)
│   │       ├── authRepository.ts
│   │       ├── statsRepository.ts
│   │       ├── goalRepository.ts
│   │       ├── disciplineRepository.ts
│   │       ├── historyRepository.ts
│   │       ├── workoutRepository.ts
│   │       ├── runRepository.ts
│   │       └── provider.ts
│   └── ui/
│       ├── context/                  # StatForgeContext (sessão, sync automático, visibilitychange + 60s, undo 5s)
│       ├── utils/                    # getLogicalTodayDateKey(now, cutoffHour), getTimeUntilDayCutoff(), formatação
│       ├── components/               # HUD, Risco, Briefing, Próxima Ação, Heatmap 35d, Academia, Corrida, Sandbox
│       ├── pages/                    # AuthPage, HudPage, GoalsPage, TrainingPage (Academia/Corrida), DisciplinePage, HistoryPage, ProfilePage
│       └── styles/                   # Tailwind CSS + tokens Dark HUD
└── tests/
    └── e2e/                          # Suíte Playwright (360x800, 390x844, 1280x800)
```

### Regras de Dependência

```text
src/ui/ ──► src/core/services/ ──► src/core/rules/ + src/core/entities/
   │                                       ▲
   └──► src/infra/ (via AppDataProvider) ──┘

Módulos desacoplados dentro de src/core/:
  workout.ts / run.ts  ✕ (ZERO import/efeito) ✕  xp.ts / discipline.ts / goal.ts / history.ts
```

---

## 3. Contratos TypeScript Exatos (`src/core/`)

### 3.1 Tipos Primitivos

```ts
export type DateKey = string; // 'YYYY-MM-DD'
export type IsoWeekKey = string; // 'YYYY-Www' (ex.: '2026-W52')
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0=Dom .. 6=Sáb
export type DayCutoffHour = 0 | 1 | 2 | 3 | 4; // "Madrugada Amiga" (00h..04h)
export type DataMode = 'supabase' | 'local';
export type AttributeKind = 'primary' | 'special';
export type DefaultAttributeSlug = 'forca' | 'inteligencia' | 'energia' | 'disciplina';
```

### 3.2 Entidades Core (Gamificação: Perfil, Atributos, Metas, Disciplina, Histórico)

```ts
export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  isDemo: boolean;
  dayCutoffHour: DayCutoffHour; // default 0 (00:00); configurável até 4 (04:00)
  runningMinKm: number;         // parâmetro pessoal da Aba Corrida (default 3.0 km)
  createdAt: string;
  updatedAt: string;
}

export interface Session {
  userId: string;
  accessToken: string;
  profile: UserProfile;
  mode: DataMode;
}

export interface Attribute {
  id: string;
  userId: string;
  slug: string;        // 'forca' | 'inteligencia' | 'energia' | 'disciplina' | custom (Fase 3)
  name: string;
  kind: AttributeKind; // 'primary' | 'special'
  colorHex: string;    // '#FF4D5A' | '#22D3EE' | '#22C55E' | '#FACC15'
  icon: string;        // 'dumbbell' | 'brain' | 'zap' | 'shield'
  totalXp: number;     // inteiro >= 0 (piso absoluto 0)
  level: number;       // inteiro >= 1 (derivado de totalXp; pode rebaixar!)
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Goal {
  id: string;
  userId: string;
  attributeId: string;        // atributo com kind === 'primary'
  title: string;              // 2..100 chars
  description: string | null;
  xpReward: number;           // GOAL_XP_MIN (5) .. GOAL_XP_MAX (100)
  scheduledDays: DayOfWeek[]; // únicos ordenados 0..6
  startDate: DateKey;         // permite toggle "Começar hoje" vs "Começar amanhã" sem mudar schema
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GoalCompletion {
  id: string;
  userId: string;
  goalId: string;
  attributeId: string;
  completedDate: DateKey;
  baseXp: number;
  bonusPercentApplied: number; // 0..50
  awardedXp: number;           // Math.round(baseXp * (1 + bonusPercentApplied / 100))
  completedAt: string;
}

export interface DisciplineState {
  userId: string;
  currentStreak: number;
  bestStreak: number;
  bonusPercent: number;                       // 0, 5, ..., 50
  streakShields: number;                      // 0..2 (Escudo de Disciplina ganho a cada 14d)
  lastWeeklyBalanceAwardWeek: IsoWeekKey | null; // idempotência do bônus semanal +50 XP
  lastEvaluatedDate: DateKey | null;
  simulatedDate: DateKey | null;              // usado APENAS quando simulador está habilitado
  updatedAt: string;
}

export type DailyEvaluationStatus = 'completed' | 'failed' | 'rest' | 'shielded';

export interface AttributePenaltyDetail {
  attributeId: string;
  attributeSlug: string;
  attributeName: string;
  scheduledCount: number;
  completedCount: number;
  deltaXp: number;             // negativo (ex.: -45) ou 0 (se capped/shielded)
  levelBefore: number;
  levelAfter: number;
  demoted: boolean;            // true quando levelAfter < levelBefore
  cappedByOfflineLimit: boolean;
}

export interface DailyEvaluation {
  id: string;
  userId: string;
  evaluationDate: DateKey;          // UNIQUE por userId
  status: DailyEvaluationStatus;
  scheduledGoalsCount: number;
  completedGoalsCount: number;
  streakBefore: number;
  streakAfter: number;
  bonusPercentAfter: number;
  disciplineXpDelta: number;        // +30 | -40..0 | 0
  shieldUsed: boolean;              // true quando status === 'shielded'
  attributePenalties: AttributePenaltyDetail[];
  evaluatedAt: string;
}

export type XpEventSource =
  | 'goal_completion'
  | 'goal_undo'
  | 'discipline_daily_success'
  | 'discipline_daily_penalty'
  | 'attribute_daily_penalty'
  | 'weekly_balance_bonus';
  // ATENÇÃO: Academia e Corrida são 100% desvinculadas e NÃO emitem XpEvent!

export interface XpEvent {
  id: string;
  userId: string;
  attributeId: string;
  source: XpEventSource;
  sourceId: string | null;
  baseXp: number;
  bonusPercent: number;
  deltaXp: number;
  totalXpAfter: number;
  levelBefore: number;
  levelAfter: number;
  eventDate: DateKey;
  note: string | null;
  createdAt: string;
}
```

### 3.3 Entidades Independentes do Marco 2 (Academia/Treino & Corrida)

> **Isolamento de domínio**: estas entidades servem exclusivamente como parâmetro pessoal de organização e evolução. Não se conectam a `Goal`, `Attribute.totalXp`, `DisciplineState` nem `XpEvent`.

```ts
// src/core/entities/workout.ts
export type ExerciseMode = 'weight' | 'reps';

export interface WorkoutSession {
  id: string;
  userId: string;
  sessionDate: DateKey;   // 'YYYY-MM-DD'
  title: string;          // 2..80 chars (ex.: 'Treino A — Peito e Tríceps')
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorkoutEntry {
  id: string;
  userId: string;
  sessionId: string;
  exerciseName: string;   // 2..80 chars (ex.: 'Supino Reto', 'Flexão de Braço')
  mode: ExerciseMode;     // 'weight' (kg x séries x reps) | 'reps' (peso corporal: séries x reps)
  sets: number;           // inteiro >= 1
  reps: number;           // inteiro >= 1
  weightKg: number | null;// obrigatório > 0 se mode === 'weight'; null se mode === 'reps'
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
  exerciseKey: string;          // normalizeExerciseKey(exerciseName)
  exerciseName: string;         // nome de exibição preservado
  mode: ExerciseMode;           // 'weight' | 'reps'
  prValue: number;              // > 0 (kg no modo 'weight' ou reps no modo 'reps')
  prReps: number | null;        // opcional (> 0) no modo 'weight' (ex.: 100 kg × 3); null em 'reps'
  achievedDate: DateKey | null; // data opcional do recorde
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

// src/core/entities/run.ts
export interface RunLog {
  id: string;
  userId: string;
  runDate: DateKey;            // 'YYYY-MM-DD'
  distanceKm: number;          // > 0 (ex.: 5.2)
  durationMinutes: number;     // > 0 (ex.: 28.5)
  paceSecPerKm: number;        // Math.round((durationMinutes * 60) / distanceKm)
  minTargetKmSnapshot: number; // meta mínima pessoal vigente no momento do registro
  metMinTarget: boolean;       // distanceKm >= minTargetKmSnapshot
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}
```

### 3.4 Repositórios e `AppDataProvider` (`src/core/repositories/`)

```ts
export interface UpdateProfilePreferencesInput {
  displayName?: string;
  dayCutoffHour?: DayCutoffHour;
  runningMinKm?: number;
}

export interface AuthRepository {
  getSession(): Promise<Session | null>;
  signUp(input: { email: string; password: string; displayName: string }): Promise<Session>;
  signIn(input: { email: string; password: string }): Promise<Session>;
  signInDemo(): Promise<Session>;
  signOut(): Promise<void>;
  updateProfilePreferences(userId: string, input: UpdateProfilePreferencesInput): Promise<UserProfile>;
  resetDemoAccount?(): Promise<Session>; // Disponível no LocalDataProvider (SANDBOX DEMO)
  onAuthStateChange(listener: (session: Session | null) => void): () => void;
}

export interface CreateAttributeInput {
  name: string;     // 2..24 caracteres (trimmed)
  colorHex: string; // '#RRGGBB' (paleta neon WCAG AA)
  icon: string;     // chave de ícone Lucide suportado
}

export interface UpdateAttributeInput {
  name?: string;
  colorHex?: string;
  icon?: string;
}

export interface StatsRepository {
  listAttributes(userId: string): Promise<Attribute[]>;
  getAttributeById(userId: string, attributeId: string): Promise<Attribute | null>;
  getAttributeBySlug(userId: string, slug: string): Promise<Attribute | null>;
  createAttribute(
    userId: string,
    input: CreateAttributeInput & { slug: string; sortOrder: number },
  ): Promise<Attribute>;
  updateAttribute(userId: string, attributeId: string, input: UpdateAttributeInput): Promise<Attribute>;
  deleteAttribute(userId: string, attributeId: string): Promise<void>;
  updateAttributeProgress(userId: string, attributeId: string, totalXp: number, level: number): Promise<Attribute>;
}

export interface GoalRepository {
  listGoals(userId: string, options?: { includeInactive?: boolean }): Promise<Goal[]>;
  getGoalById(userId: string, goalId: string): Promise<Goal | null>;
  createGoal(userId: string, input: CreateGoalInput): Promise<Goal>;
  updateGoal(userId: string, goalId: string, input: UpdateGoalInput): Promise<Goal>;
  deleteGoal(userId: string, goalId: string): Promise<void>;
  listCompletionsByDate(userId: string, dateKey: DateKey): Promise<GoalCompletion[]>;
  listCompletionsInRange(userId: string, fromDate: DateKey, toDate: DateKey): Promise<GoalCompletion[]>;
  createCompletion(userId: string, input: Omit<GoalCompletion, 'id' | 'userId' | 'completedAt'>): Promise<GoalCompletion>;
  deleteCompletion(userId: string, goalId: string, dateKey: DateKey): Promise<GoalCompletion | null>;
  purgeFutureCompletions(userId: string, afterDateKey: DateKey): Promise<number>;
}

export interface DisciplineRepository {
  getState(userId: string): Promise<DisciplineState>;
  saveState(userId: string, state: Omit<DisciplineState, 'userId' | 'updatedAt'>): Promise<DisciplineState>;
  getEvaluationByDate(userId: string, dateKey: DateKey): Promise<DailyEvaluation | null>;
  listEvaluations(userId: string, limit?: number): Promise<DailyEvaluation[]>;
  createEvaluation(userId: string, input: Omit<DailyEvaluation, 'id' | 'userId' | 'evaluatedAt'>): Promise<DailyEvaluation>;
  purgeFutureEvaluations(userId: string, afterDateKey: DateKey): Promise<number>;
}

export interface HistoryRepository {
  listXpEvents(userId: string, options?: { attributeId?: string; limit?: number }): Promise<XpEvent[]>;
  appendXpEvent(userId: string, input: CreateXpEventInput): Promise<XpEvent>;
  purgeFutureEvents(userId: string, afterDateKey: DateKey): Promise<number>;
}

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
  entries: CreateWorkoutEntryInput[]; // substituição atômica dos exercícios da sessão
}

export interface WorkoutRepository {
  listSessions(userId: string, limit?: number): Promise<WorkoutSessionWithEntries[]>;
  createSession(userId: string, input: CreateWorkoutSessionInput): Promise<WorkoutSessionWithEntries>;
  updateSession(userId: string, sessionId: string, input: UpdateWorkoutSessionInput): Promise<WorkoutSessionWithEntries>;
  deleteSession(userId: string, sessionId: string): Promise<void>;
  addEntry(userId: string, sessionId: string, input: CreateWorkoutEntryInput): Promise<WorkoutEntry>;
  deleteEntry(userId: string, entryId: string): Promise<void>;
  listExercisePRs(userId: string): Promise<ExercisePersonalRecord[]>;
  upsertExercisePR(userId: string, input: UpsertExercisePRInput): Promise<ExercisePersonalRecord>;
  deleteExercisePR(userId: string, exerciseKey: string, mode: ExerciseMode): Promise<void>;
}

export interface CreateRunLogInput {
  runDate: DateKey;
  distanceKm: number;
  durationMinutes: number;
  minTargetKmSnapshot: number;
  notes?: string | null;
}

export interface RunRepository {
  listRuns(userId: string, limit?: number): Promise<RunLog[]>;
  createRun(userId: string, input: CreateRunLogInput): Promise<RunLog>;
  deleteRun(userId: string, runId: string): Promise<void>;
}

export interface BackupRepository {
  exportUserBackup(userId: string): Promise<LocalBackupPayload>;
  importUserBackup(userId: string, payload: unknown): Promise<void>;
}

export interface SyncStatusSnapshot {
  pendingCount: number;
  isOnline: boolean;
  lastSyncedAt: string | null;
}

export interface AppDataProvider {
  readonly mode: DataMode;
  readonly auth: AuthRepository;
  readonly stats: StatsRepository;
  readonly goals: GoalRepository;
  readonly discipline: DisciplineRepository;
  readonly history: HistoryRepository;
  readonly workout: WorkoutRepository;
  readonly run: RunRepository;
  readonly backup?: BackupRepository; // Presente no LocalDataProvider
  getSyncStatus?(): SyncStatusSnapshot; // Presente no SupabaseDataProvider (SyncQueue)
  flushSyncQueue?(): Promise<void>;
}
```

---

## 4. Regras Matemáticas Determinísticas (`src/core/rules/`)

### 4.1 Curva de XP, Limite de Metas (`5..100`) e Nível (`src/core/rules/xp.ts`)

Constantes canônicas de metas (fonte única de verdade em `src/core/rules/xp.ts` — `[P1]` / `[P2]`):
- `GOAL_XP_MIN = 5` e `GOAL_XP_MAX = 100` (evita inflação de progressão; metas legadas `> 100` recebem clamp suave para `100` na migração local/importação e no upgrade SQL sem alterar `goal_completions` nem `xp_events` passados).
- `GOAL_DIFFICULTY_PRESETS`: `Leve` (`10 XP`), `Média` (`25 XP`), `Difícil` (`50 XP`), `Épica` (`100 XP`) — com ajuste personalizado opcional em `5..100` e preview contextual `% da barra atual do atributo`.

Curva determinística inalterada para todos os 4 atributos:
- `xpRequiredForNextLevel(L) = 100 + (L - 1) * 50`
- `minTotalXpForLevel(L) = 25 * (L - 1) * (L + 2)`
- Nv.1 (`0..99`, barra `100`), Nv.2 (`100..249`, barra `150`), Nv.3 (`250..449`, barra `200`), Nv.4 (`450..699`, barra `250`), Nv.5 (`700..999`, barra `300`).
- `applyDisciplineBonus(baseXp, bonusPercent) = Math.round(baseXp * (1 + bonusPercent / 100))` (aplicado apenas em metas de atributos `primary`).
- `clampTotalXp(currentXp, deltaXp) = Math.max(0, Math.floor(currentXp) + Math.trunc(deltaXp))`.

### 4.2 Penalidade Hardcore de 30% nos Atributos Principais (COM Rebaixamento de Nível)

Regra confirmada pelo usuário (`[M2-A]`):

```ts
export const ATTRIBUTE_PENALTY_RATIO = 0.3;
export const ATTRIBUTE_PENALTY_MIN_XP = 30;
export const MAX_OFFLINE_ATTRIBUTE_PENALTIES = 3;

export function calculateAttributePenaltyXp(level: number): number {
  const xpReq = xpRequiredForNextLevel(level);
  const raw = xpReq * ATTRIBUTE_PENALTY_RATIO;
  return Math.max(ATTRIBUTE_PENALTY_MIN_XP, Math.round(raw / 5) * 5);
}
```

| Nível Atual ($L$) | Barra do Nível (`xpReq`) | Queda Hardcore (`30%` em múltiplos de 5) | Exemplo de Rebaixamento (piso `0 XP`) |
|---:|---:|---:|---|
| 1 | `100 XP` | **`-30 XP`** | `20 XP` (Nv.1) → `0 XP` (Nv.1, piso `0`) |
| 2 | `150 XP` | **`-45 XP`** | `120 XP` (Nv.2) → `75 XP` (**rebaixa para Nv.1**) |
| 3 | `200 XP` | **`-60 XP`** | `265 XP` (Nv.3) → `205 XP` (**rebaixa para Nv.2**) |
| 4 | `250 XP` | **`-75 XP`** | `470 XP` (Nv.4) → `395 XP` (**rebaixa para Nv.3**) |
| 5 | `300 XP` | **`-90 XP`** | `720 XP` (Nv.5) → `630 XP` (**rebaixa para Nv.4**) |

Regras de aplicação por atributo `primary` (`Força`, `Inteligência`, `Energia`) ao avaliar `evaluationDate`:
1. **`0` metas agendadas** daquele atributo no dia → **Neutro** (`deltaXp = 0`).
2. **`≥ 1` meta concluída** dentre `N` agendadas do atributo → **Protegido** (`deltaXp = 0`).
   - *Atenção*: se o usuário tinha 3 metas de Força e concluiu 1, **Força fica protegida**, mas a **Disciplina** continua considerando o dia como falho (porque exige `3/3`).
3. **`0` de `N` metas concluídas** do atributo (e dia **não** foi protegido por Escudo de Disciplina):
   - Aplica `-calculateAttributePenaltyXp(attr.level)` com **piso `0 XP`** (`clampTotalXp(attr.totalXp, -penalty)`).
   - Recalcula `levelAfter = calculateLevelProgress(newTotalXp).level` — **pode rebaixar de nível** se o XP cruzar para baixo de `minTotalXpForLevel(levelBefore)`.
   - Como `30%` da barra de $L$ é sempre estritamente menor que a barra de $L$ e de $L - 1$, um único dia **nunca** derruba um nível inteiro.
   - Grava `XpEvent` com `source: 'attribute_daily_penalty'` e `sourceId: dailyEvaluation.id`, e registra a entrada em `DailyEvaluation.attributePenalties`.
4. **Teto de ausência longa (`MAX_OFFLINE_ATTRIBUTE_PENALTIES = 3`)**:
   - Dentro de uma execução multi-dia de `syncPendingDays`, cada atributo principal pode sofrer no máximo **3 quedas consecutivas**; a partir do 4º dia seguido falho no mesmo catch-up, marca `cappedByOfflineLimit = true` e `deltaXp = 0`.

### 4.3 Motor da Disciplina + Escudo de Disciplina (Streak Freeze)

Constantes em `src/core/rules/discipline.ts`:
- `DISCIPLINE_BONUS_STEP_DAYS = 3`, `DISCIPLINE_BONUS_STEP_PERCENT = 5`, `DISCIPLINE_BONUS_MAX_PERCENT = 50`
- `DISCIPLINE_SUCCESS_XP = 30`, `DISCIPLINE_PENALTY_XP = 40` (piso `0 XP`, pode rebaixar nível da Disciplina)
- `DISCIPLINE_SHIELD_INTERVAL_DAYS = 14`, `DISCIPLINE_SHIELD_MAX = 2`, `MAX_AUTO_SHIELDS_PER_SYNC = 1`

Regras na avaliação de `evaluationDate`:
1. **`scheduledGoals.length === 0`** → `status = 'rest'`: mantém `streak`, `bonusPercent`, `streakShields`, Disciplina `0 XP` e atributos `0 XP`.
2. **`completedGoals === scheduledGoals.length` (`> 0`)** → `status = 'completed'`:
   - `streakAfter = streakBefore + 1`, `bestStreakAfter = Math.max(bestStreakBefore, streakAfter)`, `bonusPercentAfter = calculateDisciplineBonusPercent(streakAfter)`.
   - Disciplina ganha `+30 XP`.
   - **Ganho de Escudo**: se `streakAfter > 0 && streakAfter % 14 === 0`, `streakShieldsAfter = Math.min(2, streakShieldsBefore + 1)`.
3. **`completedGoals < scheduledGoals.length` (falha agendada)**:
   - **Se `streakShieldsBefore > 0` e consumo permitido** (no fechamento normal de 1 dia ou até **1 escudo automático** no `syncPendingDays` multi-dia):
     - `status = 'shielded'`, `shieldUsed = true`, `streakShieldsAfter = streakShieldsBefore - 1`.
     - **Protege tudo naquele dia**: mantém `streakAfter = streakBefore`, mantém `bonusPercentAfter`, Disciplina `0 XP` e **isenta** a queda `-30%` nos atributos principais (reportado no **Briefing de Ontem**).
   - **Caso contrário**:
     - `status = 'failed'`, `shieldUsed = false`, `streakAfter = 0`, `bonusPercentAfter = 0`.
     - Disciplina sofre `-40 XP` (piso `0 XP`).
     - Atributos principais com `0/N` metas concluídas sofrem a penalidade Hardcore `-30%` (§4.2).

### 4.4 Nível Global do Personagem, Rank Tático & Bônus de Equilíbrio Semanal (`src/core/rules/rank.ts`)

- **Nível Global do Personagem (`[F4-1]` — baseado no XP TOTAL, NÃO na soma de níveis)**:
  - `totalCharacterXp = sum(activeAttributes.map(a => a.totalXp))` (soma do XP de todos os atributos ativos — `primary` + `Disciplina`).
  - Todo usuário novo começa com `0 XP` → **Nível 1 (`NV 01`, `0 / 250 XP`)**. Criar/excluir atributos customizados nunca infla artificialmente o nível.
  - **Curva determinística**:
    - `characterXpRequiredForNextLevel(L) = 250 + (L - 1) * 100`
    - `minTotalXpForCharacterLevel(L) = 50 * (L - 1) * (L + 3)`
    - Tabela: `Nv.1` (`0..249`, barra `250`), `Nv.2` (`250..599`, barra `350`), `Nv.3` (`600..1049`, barra `450`), `Nv.4` (`1050..1599`, barra `550`), `Nv.5` (`1600..2249`, barra `650`), `Nv.10` (`5850+`), `Nv.14` (`11050+`), `Nv.20` (`21850+`).
  - `calculateCharacterProgress(totalCharacterXp): LevelProgress` retorna `level`, `totalXp`, `currentLevelMinXp`, `nextLevelMinXp`, `xpInCurrentLevel`, `xpRequiredForNextLevel`, `progressPercent`.

- **Rank Tático Global (`calculateTacticalRank(attributes)` — derivado de `characterLevel`)**:

| `characterLevel` | `code` | `label` |
|---:|---|---|
| `1 .. 3` | `recruta` | **Recruta** *(início em Nv. 1)* |
| `4 .. 7` | `operador` | **Operador** |
| `8 .. 13` | `veterano` | **Veterano** |
| `14 .. 19` | `elite` | **Elite** |
| `20+` | `forjado` | **Forjado** |

- **Bônus de Equilíbrio Semanal (`WEEKLY_BALANCE_BONUS_XP = 50`) — dinâmico para atributos customizados**:
  - Identificador da semana: `getIsoWeekKey(dateKey)` (`'YYYY-Www'`, segunda a domingo).
  - Considera todos os atributos `primary` ativos (`activePrimary = attributes.filter(a => a.isActive && a.kind === 'primary')`):
    - Se `activePrimary.length >= 2`: exige ≥ 1 `GoalCompletion` na semana atual em **cada** atributo `primary` ativo.
    - Se `activePrimary.length === 1`: exige ≥ 3 `GoalCompletion` na semana atual nesse atributo.
  - Se cumprido e `disciplineState.lastWeeklyBalanceAwardWeek !== weekKey`: credita `+50 XP` na **Disciplina**, grava `XpEvent` (`source: 'weekly_balance_bonus'`) e marca `lastWeeklyBalanceAwardWeek = weekKey` (idempotente).

### 4.4.1 CRUD de Atributos Principais Customizáveis (`[F4-2]` — `src/core/rules/attributes.ts`)

- Constantes: `MIN_PRIMARY_ATTRIBUTES = 1`, `MAX_PRIMARY_ATTRIBUTES = 7` (até 8 eixos totais no Radar contando `Disciplina`).
- `generateUniqueAttributeSlug(name, existingSlugs)`: normaliza acentos (`NFD`), gera kebab-case `[a-z0-9-]` (`2..48` chars), impede `'disciplina'` e resolve colisões com sufixo `-2`, `-3`, ...
- **Guardrails obrigatórios em `StatForgeService`**:
  - `createAttribute(userId, input)`: valida `name` (`2..24` chars), `colorHex` (`^#[0-9A-Fa-f]{6}$`), `icon`, e `activePrimary.length < MAX_PRIMARY_ATTRIBUTES`; cria com `kind: 'primary'`, `totalXp: 0`, `level: 1`, `isActive: true`.
  - `updateAttribute(userId, attributeId, input)`: **bloqueia** qualquer edição se `attr.kind === 'special' || attr.slug === 'disciplina'` (`Disciplina` é fixa/protegida). Atualiza `name`, `colorHex` e `icon`, preservando `slug`, `totalXp` e `level` (assim, renomear `Força` mantém `recentStat` de Academia vinculado a `slug === 'forca'` e `Energia` a `slug === 'energia'`).
  - `deleteAttribute(userId, attributeId)`: **bloqueia** se `attr.kind === 'special' || attr.slug === 'disciplina'` **OU** se `activePrimary.length <= MIN_PRIMARY_ATTRIBUTES` (`1`). Ao excluir um `primary`, remove o atributo e suas metas/conclusões/eventos vinculados (`ON DELETE CASCADE` no Postgres; limpeza equivalente no Local).
- **Compatibilidade SQL (`supabase/schema.sql`)**: **ZERO migração destrutiva necessária** — `public.attributes` já possui `slug`, `name`, `kind`, `color_hex`, `icon`, `sort_order`, `is_active`, `UNIQUE (user_id, slug)`, RLS completo (`SELECT/INSERT/UPDATE/DELETE` por `auth.uid() = user_id`) e `ON DELETE CASCADE` nas FKs de `goals`, `goal_completions` e `xp_events`.

### 4.5 Micro-estados de Risco e Card "Próxima Ação" (`src/core/rules/nextAction.ts`)

- **Micro-estado por atributo `primary` no dia atual (`[P3]`)**:
  - `scheduledCount === 0` → `'neutral'` (`Sem metas hoje`).
  - `completedCount >= scheduledCount` → `'protected'` (`Tudo feito (X/X)` — todas as metas do atributo concluídas).
  - `1 <= completedCount < scheduledCount` → `'protected'` (`Queda evitada (X/N)` — atributo salvo do `-30%`, mas ainda faltam metas para o streak da Disciplina; evita confusão com o Escudo de Disciplina).
  - `scheduledCount > 0 && completedCount === 0` → `'at_risk'` (`Em risco (0/N) · faça 1 para evitar -X XP` + `willDemoteIfFailed: boolean` indicando se perder `-X XP` rebaixará o nível!).
- **Priorização do Card "Próxima Ação"**:
  1. Se restar apenas **1 meta pendente** no dia inteiro → destacar como *"Feche seu streak de hoje!"*.
  2. Senão, priorizar a meta pendente cujo atributo esteja `'at_risk'` (`0/N`) com maior penalidade em jogo (desempate por `xpReward` descendente).
  3. Senão, primeira meta pendente restante do dia (maior `xpReward`).
  4. Se todas estiverem concluídas ou não houver metas hoje → estado de conclusão/descanso.

### 4.6 Regras Puras de Academia & Corrida (100% Independentes)

- **Academia (`src/core/rules/workout.ts`)**:
  - `normalizeExerciseKey(name)`: `name.trim().toLowerCase().replace(/\s+/g, ' ')`.
  - `calculateWorkoutEntryVolume(entry)`: `mode === 'weight' ? sets * reps * (weightKg ?? 0) : sets * reps`.
  - `buildExerciseEvolutionTable(sessions, manualPRs = [])`: agrupa por `(exerciseKey, mode)`, ordena por `lastDate DESC`, calcula `lastValue` (`weightKg` ou `reps`), `previousValue`, `deltaValue` (`+/-`), `lastVolume` e combina o PR exibido com os PRs manuais (`ExercisePersonalRecord`):
    - `sessionRecord`: máximo registrado nas sessões daquele `(exerciseKey, mode)`.
    - Se existir `manualPR` com `manualPR.prValue >= sessionRecord` (ou sem sessão): `personalRecord = manualPR.prValue`, `personalRecordReps = manualPR.prReps`, `prSource = 'manual'`.
    - Caso contrário: `personalRecord = sessionRecord`, `personalRecordReps = null`, `prSource = 'session'`.
    - Expõe `manualPR: ExercisePersonalRecord | null` na linha para edição direta ou remoção (`deleteExercisePR` retorna ao PR automático das sessões).
    - **Totalmente independente**: editar sessão (`updateWorkoutSession`) ou definir/remover PR (`upsertExercisePR` / `deleteExercisePR`) **NUNCA** altera metas diárias, XP ou Disciplina.
  - `buildStrengthRecentStat(sessions, manualPRs = [])`: resumo curto para rodapé informativo do card **Força** (ex.: `"Supino Reto 80 kg · PR"` ou `"Flexão 4×25 · 100 reps"`).
- **Corrida (`src/core/rules/run.ts`)**:
  - `calculatePaceSecPerKm(distanceKm, durationMinutes) = Math.round((durationMinutes * 60) / distanceKm)`.
  - `formatPace(paceSecPerKm)`: `"M:SS /km"` (ex.: `325` → `"5:25 /km"`).
  - `buildRunStatsSummary(logs, effectiveToday)`: calcula `weeklyDistanceKm` (últimos 7 dias), `monthlyDistanceKm` (últimos 30 dias), `bestDistanceKm`, `bestPaceSecPerKm`, `targetHitRatePercent` e `rows` com `deltaDistanceKm` e `deltaPaceSec` vs corrida anterior.
  - `buildEnergyRecentStat(logs, effectiveToday)`: resumo curto para rodapé informativo do card **Energia** (ex.: `"12,4 km/sem · 5:25/km"`).

---

## 5. Separação Real vs. `SANDBOX DEMO`, "Madrugada Amiga" e Fix de Datas Futuras

### 5.1 "Madrugada Amiga" (`dayCutoffHour: 0..4`)
- Na borda (`src/ui/utils/date.ts`):
  ```ts
  export function getLogicalTodayDateKey(now: Date = new Date(), dayCutoffHour: DayCutoffHour = 0): DateKey {
    const localKey = formatLocalDateKey(now);
    return now.getHours() < dayCutoffHour ? addDays(localKey, -1) : localKey;
  }
  ```
- `getTimeUntilDayCutoff(now, dayCutoffHour)`: calcula horas/minutos restantes até a próxima virada lógica (`dayCutoffHour:00`), marcando `isUrgent = totalMinutes <= 120` para destaque âmbar quando houver metas pendentes.

### 5.2 Contas Reais vs. `SANDBOX DEMO`

```ts
export function isTimeSimulatorAllowed(profile: UserProfile, envFlagEnabled: boolean): boolean {
  return profile.isDemo || envFlagEnabled;
}

export function resolveEffectiveDate(
  state: DisciplineState,
  logicalRealToday: DateKey,
  simulatorAllowed: boolean,
): DateKey {
  if (!simulatorAllowed) return logicalRealToday;
  return state.simulatedDate ?? logicalRealToday;
}
```

| Comportamento | Conta Real (`!isDemo && !VITE_ENABLE_TIME_SIMULATOR`) | `SANDBOX DEMO` (`isDemo || VITE_ENABLE_TIME_SIMULATOR=true`) |
|---|---|---|
| Data efetiva | Sempre `logicalRealToday` (ignora qualquer `simulatedDate`) | `simulatedDate ?? logicalRealToday` |
| Avançar dia (`+1 dia`) | **Removido / proibido** | Disponível no card `SANDBOX DEMO` |
| Fechamento diário | 100% automático (`syncPendingDays` na abertura, `visibilitychange` e timer de `60s`) + contagem regressiva `"Dia fecha em XhYm"` | Automático + botão `+1 dia (Fechar e Avaliar)` + faixa fixa quando `simulatedDate !== logicalRealToday` |
| Gravação em datas futuras (`> logicalRealToday`) | **Bloqueada** no serviço (`StatForgeService` recusa avaliar data `>= logicalRealToday`) | Permitida somente na simulação |
| `Restaurar data real` | N/A | Limpa `simulatedDate = null` **E expurga** `daily_evaluations`, `goal_completions` e `xp_events` com data `> logicalRealToday`, recalibrando `lastEvaluatedDate` (corrige o bug latente de travar check-ins futuros!) |
| `Resetar Demo` | N/A | Apaga o bucket `demo-user-local` e recria seed limpo (com metas, treinos de Academia kg/flexões e corridas de exemplo) |

---

## 6. Estratégia Dual (`src/infra/`) — Backup JSON Local & `SyncQueue` Supabase

### 6.1 Local Fallback Multiusuário (`src/infra/local/`)
- Bucket isolado por conta (`statforge:v1:user:<userId>:data`):
  `{ attributes, goals, completions, disciplineState, evaluations, xpEvents, workoutSessions, workoutEntries, exercisePRs, runLogs }`
- **Backup JSON (`exportUserBackup` / `importUserBackup`) e Migração Local**:
  - Exporta `{ schemaVersion: 2, exportedAt, preferences: { dayCutoffHour, runningMinKm }, data: bucket }` do usuário autenticado (incluindo `exercisePRs`, tratado como opcional `exercisePRs ?? []` na migração/importação para 100% de retrocompatibilidade com backups v2 anteriores a `[P4]`).
  - Import e migração local validam `schemaVersion === 2`, aplicam **clamp suave** (`Math.min(GOAL_XP_MAX, Math.max(GOAL_XP_MIN, goal.xpReward))`) em metas legadas (`> 100 XP`) **sem alterar `completions` nem `xpEvents` históricos**, reescrevem os `userId` internos para o `userId` logado e gravam **exclusivamente** em `statforge:v1:user:<userId>:data` — nunca afetam outras contas locais nem `auth:users`.
- **Seed da Conta Demo (`seedDemo.ts`)**:
  - Idempotente + recriável por `resetDemoAccount()`.
  - Inclui 4 atributos, 3 metas, 2 dias de streak (a 1 dia do `+5%`), **2 sessões de Academia** (ex.: Supino Reto com `kg` em 2 datas mostrando evolução + Flexão de Braço em `reps`) e **3 Corridas** (mostrando evolução de distância/pace e meta mínima).

### 6.2 Supabase + `SyncQueue` Leve (`src/infra/supabase/`)
- Todas as 10 tabelas operam com `.eq('user_id', userId)` + RLS `auth.uid() = user_id`.
- **`SyncQueue` (`src/infra/supabase/syncQueue.ts`)**:
  - Persistida por conta em `statforge:v1:sync-queue:<userId>`.
  - Quando uma escrita falha por falta de rede (`!navigator.onLine` ou erro de conexão) no modo Supabase, enfileira a mutação com `id`, `entity`, `action`, `payload`, `createdAt`.
  - Ao receber evento `window.addEventListener('online', ...)` ou na reabertura autenticada, drena a fila em FIFO com retry simples e atualiza `SyncStatusSnapshot` (`pendingCount`, `isOnline`, `lastSyncedAt`).

---

## 7. Sistema Vivo (`[F3-1]`) e Gráfico de Diamante (`[F3-2]`)

- **Port & Adapter de Feedback (`src/core/events/feedback.ts` + `src/infra/audio/systemSynth.ts`)**:
  - `src/core/` emite apenas eventos semânticos via `FeedbackEffectSink` opcional (default `noopFeedbackSink`), com coalescência por prioridade (`pickHighestPriorityFeedbackEvent`) para evitar sons/overlays sobrepostos.
  - No Web, `systemSynth.ts` usa **1 único `AudioContext` singleton** (Web Audio API pura, volume `≤22%`, `resume()` em `try/catch`, ignora `document.hidden`), salvando preferências `{ soundEnabled, motionMode: 'full' | 'soft' }` **por dispositivo** em `statforge:v1:device:feedback`.
  - No futuro React Native / Expo, substitui-se apenas o adapter (`expo-haptics` + `expo-av`) mantendo `src/core/` intacto.
  - Animações CSS (`src/ui/styles/animations.css`) usam exclusivamente `transform`/`opacity` respeitando `prefers-reduced-motion`, e `FeedbackOverlay` é sempre não-bloqueante (`pointer-events-none`).
- **Gráfico de Radar Dinâmico de `N` Eixos (`src/core/rules/diamond.ts` + `AttributeDiamondChart.tsx` — `[F3-2]`/`[F4-2]`)**:
  - Normalização pura adaptada para `N` atributos ativos (`N >= 2`: `3` triângulo, `4` diamante, `5` pentágono, `6` hexágono, até `8` octógono), posicionando vértices em $\theta_i = -\frac{\pi}{2} + \frac{2\pi i}{N}$ (com fallback de losango fino se `N === 2`) em SVG puro responsivo no Perfil.
- **Identidade e Login Limpo (`[F4-3]`/`[F4-4]`)**:
  - `BrandLogo.tsx` renderiza `/icons/statforge-logo.png` na `AuthPage`, header mobile, `DesktopSidebar` (ao lado de `sidebar-user-name`) e favicon/PWA, substituindo o quadrado textual `"SF"`.
  - `AuthPage.tsx` sem rodapé de lista fixa de atributos e exibindo banner de modo **apenas** quando `mode === 'local'` (oculto em `mode === 'supabase'`).

---

## 8. Checklist de Verificação Arquitetural (Marco 2 + Fase 3)

- [ ] `src/core/` tem **zero** imports de DOM/browser/React/`@supabase`/`import.meta`.
- [ ] Penalidade Hardcore **30%** (múltiplos de 5, piso `0 XP`, rebaixamento de nível permitido, teto 3 quedas offline) + Escudo de Disciplina (14d, máx. 2, máx. 1 auto-consumo em catch-up) + Rank Tático + Bônus de Equilíbrio semanal (`+50 XP`) cobertos por Vitest.
- [ ] Academia (`workout_sessions`, `workout_entries` com `weight` e `reps`, `exercise_prs`) e Corrida (`run_logs`, `running_min_km`) **100% desvinculadas** de metas/XP/Disciplina (verificado em código, SQL e E2E).
- [ ] `supabase/schema.sql` habilita RLS com policies `auth.uid() = user_id` nas **11 tabelas de usuário**.
- [ ] Contas reais sem simulador de tempo e sem escrita em datas futuras; `SANDBOX DEMO` com expurgo de datas futuras em `Restaurar data real` e `Resetar Demo`.
