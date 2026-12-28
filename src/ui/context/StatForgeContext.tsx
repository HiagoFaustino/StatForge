import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  StatForgeService,
  buildEnergyRecentStat,
  buildStrengthRecentStat,
  getScheduledGoalsForDate,
  getWeekBounds,
  isTimeSimulatorAllowed,
  pickHighestPriorityFeedbackEvent,
  resolveEffectiveDate,
  type Attribute,
  type CreateGoalInput,
  type CreateWorkoutSessionInput,
  type DailyEvaluation,
  type DataMode,
  type DateKey,
  type DayCutoffHour,
  type DisciplineState,
  type ExerciseMode,
  type ExercisePersonalRecord,
  type FeedbackEffectSink,
  type FeedbackEvent,
  type Goal,
  type GoalCompletion,
  type LocalBackupPayload,
  type RunLog,
  type Session,
  type SignInInput,
  type SignUpInput,
  type SyncStatusSnapshot,
  type UpdateGoalInput,
  type UpdateWorkoutSessionInput,
  type UpsertExercisePRInput,
  type WorkoutSessionWithEntries,
  type XpEvent,
} from '../../core';
import { createAppDataProvider, isTimeSimulatorFlagEnabled } from '../../infra';
import {
  readDeviceFeedbackPrefs,
  systemAudioSynth,
  writeDeviceFeedbackPrefs,
  type MotionMode,
} from '../../infra/audio/systemSynth';
import type { SystemOverlayData } from '../components/FeedbackOverlay';
import { getLogicalTodayDateKey } from '../utils/date';

export type NavTab =
  | 'hud'
  | 'goals'
  | 'workout'
  | 'run'
  | 'discipline'
  | 'history'
  | 'profile';

export interface ToastMessage {
  id: string;
  tone: 'xp' | 'neutral' | 'error' | 'success';
  title: string;
  subtitle?: string;
  accentColor?: string;
  undoGoalId?: string;
  undoDateKey?: DateKey;
  durationMs?: number;
}

export interface LevelUpBannerData {
  id: string;
  attributeName: string;
  attributeSlug: string;
  newLevel: number;
}

export interface DisciplineFeedbackBanner {
  id: string;
  evaluation: DailyEvaluation;
  headline: string;
  detail: string;
}

interface StatForgeContextValue {
  mode: DataMode;
  authLoading: boolean;
  dataLoading: boolean;
  dataError: string | null;
  session: Session | null;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;

  simulatorAllowed: boolean;
  isDateSimulated: boolean;
  dayCutoffHour: DayCutoffHour;
  runningMinKm: number;
  realToday: DateKey;
  effectiveDate: DateKey;
  syncStatus: SyncStatusSnapshot;

  attributes: Attribute[];
  primaryAttributes: Attribute[];
  disciplineAttribute: Attribute | null;
  goals: Goal[];
  todayGoals: Goal[];
  completionsToday: GoalCompletion[];
  weekCompletions: GoalCompletion[];
  disciplineState: DisciplineState | null;
  evaluations: DailyEvaluation[];
  xpEvents: XpEvent[];
  highlightedAttrId: string | null;

  // Independent Marco 2 modules (Academia & Corrida — zero XP/metas/Disciplina coupling)
  workoutSessions: WorkoutSessionWithEntries[];
  exercisePRs: ExercisePersonalRecord[];
  runLogs: RunLog[];
  strengthRecentStat: string | null;
  energyRecentStat: string | null;

  toast: ToastMessage | null;
  dismissToast: () => void;
  pauseToastTimer: () => void;
  resumeToastTimer: () => void;
  triggerToastUndo: () => Promise<void>;

  levelUpBanner: LevelUpBannerData | null;
  dismissLevelUp: () => void;
  systemOverlay: SystemOverlayData | null;
  soundEnabled: boolean;
  motionMode: MotionMode;
  toggleSound: () => void;
  testSound: () => void;
  setMotionMode: (mode: MotionMode) => void;
  disciplineFeedback: DisciplineFeedbackBanner | null;
  dismissDisciplineFeedback: () => void;
  briefingEvaluations: DailyEvaluation[];
  dismissBriefing: () => void;

  signIn: (input: SignInInput) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<void>;
  signInDemo: () => Promise<void>;
  signOut: () => Promise<void>;
  updatePreferences: (input: { dayCutoffHour?: DayCutoffHour; runningMinKm?: number }) => Promise<void>;

  refreshAll: () => Promise<void>;
  createGoal: (input: Omit<CreateGoalInput, 'startDate'> & { startDate?: DateKey }) => Promise<Goal>;
  updateGoal: (goalId: string, input: UpdateGoalInput) => Promise<Goal>;
  deleteGoal: (goalId: string) => Promise<void>;
  toggleGoal: (goalId: string, fromUndo?: boolean) => Promise<void>;

  createAttribute: (input: { name: string; colorHex: string; icon: string }) => Promise<Attribute>;
  updateAttribute: (
    attributeId: string,
    input: { name?: string; colorHex?: string; icon?: string },
  ) => Promise<Attribute>;
  deleteAttribute: (attributeId: string) => Promise<void>;

  closeCurrentDayAndAdvance: () => Promise<DailyEvaluation>;
  resetSimulatedDate: () => Promise<void>;
  resetDemoAccount: () => Promise<void>;

  // Academia & Corrida (independent)
  createWorkoutSession: (input: CreateWorkoutSessionInput) => Promise<WorkoutSessionWithEntries>;
  updateWorkoutSession: (
    sessionId: string,
    input: UpdateWorkoutSessionInput,
  ) => Promise<WorkoutSessionWithEntries>;
  deleteWorkoutSession: (sessionId: string) => Promise<void>;
  upsertExercisePR: (input: UpsertExercisePRInput) => Promise<ExercisePersonalRecord>;
  deleteExercisePR: (exerciseKey: string, mode: ExerciseMode) => Promise<void>;
  createRunLog: (input: {
    runDate: DateKey;
    distanceKm: number;
    durationMinutes: number;
    notes?: string | null;
  }) => Promise<RunLog>;
  deleteRunLog: (runId: string) => Promise<void>;

  // Backup JSON (Local mode)
  canUseBackup: boolean;
  exportBackup: () => Promise<LocalBackupPayload>;
  importBackup: (payload: unknown) => Promise<void>;
}

const StatForgeContext = createContext<StatForgeContextValue | null>(null);

function makeBannerId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function resolveInitialTabFromHash(): NavTab {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  if (hash === 'goals' || hash === 'discipline' || hash === 'history' || hash === 'profile') {
    return hash;
  }
  if (hash === 'training' || hash === 'workout' || hash === 'academia') {
    return 'workout';
  }
  if (hash === 'run' || hash === 'corrida') {
    return 'run';
  }
  return 'hud';
}

export function StatForgeProvider({ children }: { children: React.ReactNode }) {
  const [feedbackPrefs, setFeedbackPrefs] = useState(() => readDeviceFeedbackPrefs());
  const soundEnabledRef = useRef(feedbackPrefs.soundEnabled);
  soundEnabledRef.current = feedbackPrefs.soundEnabled;

  const [systemOverlay, setSystemOverlay] = useState<SystemOverlayData | null>(null);
  const overlayTimerRef = useRef<number | null>(null);
  const eventBatchRef = useRef<FeedbackEvent[]>([]);
  const eventFlushRef = useRef<number | null>(null);

  const flushFeedbackEvents = useCallback(() => {
    eventFlushRef.current = null;
    const batch = eventBatchRef.current;
    eventBatchRef.current = [];
    const winner = pickHighestPriorityFeedbackEvent(batch);
    if (!winner) return;

    systemAudioSynth.play(winner.type, soundEnabledRef.current);

    if (
      winner.type === 'tactical_rank_up' ||
      winner.type === 'attribute_level_up' ||
      winner.type === 'pr_achieved' ||
      winner.type === 'discipline_shield_used' ||
      winner.type === 'discipline_shield_earned'
    ) {
      if (overlayTimerRef.current !== null) {
        window.clearTimeout(overlayTimerRef.current);
      }
      setSystemOverlay({ id: makeBannerId(), event: winner });
      overlayTimerRef.current = window.setTimeout(() => {
        setSystemOverlay(null);
      }, 2100);
    }
  }, []);

  const feedbackSink = useMemo<FeedbackEffectSink>(
    () => ({
      emit(event: FeedbackEvent) {
        eventBatchRef.current.push(event);
        if (eventFlushRef.current === null) {
          eventFlushRef.current = window.setTimeout(flushFeedbackEvents, 16);
        }
      },
      unlock() {
        systemAudioSynth.unlock();
      },
    }),
    [flushFeedbackEvents],
  );

  const provider = useMemo(() => createAppDataProvider(), []);
  const service = useMemo(() => new StatForgeService(provider, feedbackSink), [provider, feedbackSink]);
  const envSimulatorFlag = useMemo(() => isTimeSimulatorFlagEnabled(), []);

  const toggleSound = useCallback(() => {
    systemAudioSynth.unlock();
    setFeedbackPrefs((prev) => {
      const next = { ...prev, soundEnabled: !prev.soundEnabled };
      writeDeviceFeedbackPrefs(next);
      if (next.soundEnabled) {
        systemAudioSynth.playUiSound('confirm', true);
      }
      return next;
    });
  }, []);

  const testSound = useCallback(() => {
    systemAudioSynth.unlock();
    systemAudioSynth.playUiSound('test', true);
  }, []);

  const setMotionMode = useCallback((motionMode: MotionMode) => {
    setFeedbackPrefs((prev) => {
      const next = { ...prev, motionMode };
      writeDeviceFeedbackPrefs(next);
      return next;
    });
  }, []);

  useEffect(() => {
    const unlock = () => {
      systemAudioSynth.unlock();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      if (overlayTimerRef.current !== null) window.clearTimeout(overlayTimerRef.current);
      if (eventFlushRef.current !== null) window.clearTimeout(eventFlushRef.current);
    };
  }, []);

  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [activeTab, setActiveTabState] = useState<NavTab>(() => resolveInitialTabFromHash());
  const activeTabRef = useRef<NavTab>(activeTab);
  activeTabRef.current = activeTab;

  const setActiveTab = useCallback((tab: NavTab) => {
    if (tab !== activeTabRef.current) {
      systemAudioSynth.playUiSound('tab', soundEnabledRef.current);
    }
    setActiveTabState(tab);
  }, []);
  const [clockTick, setClockTick] = useState(0);

  const [attributes, setAttributes] = useState<Attribute[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [completionsToday, setCompletionsToday] = useState<GoalCompletion[]>([]);
  const [weekCompletions, setWeekCompletions] = useState<GoalCompletion[]>([]);
  const [disciplineState, setDisciplineState] = useState<DisciplineState | null>(null);
  const [evaluations, setEvaluations] = useState<DailyEvaluation[]>([]);
  const [xpEvents, setXpEvents] = useState<XpEvent[]>([]);
  const [workoutSessions, setWorkoutSessions] = useState<WorkoutSessionWithEntries[]>([]);
  const [exercisePRs, setExercisePRs] = useState<ExercisePersonalRecord[]>([]);
  const [runLogs, setRunLogs] = useState<RunLog[]>([]);
  const [highlightedAttrId, setHighlightedAttrId] = useState<string | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [levelUpBanner, setLevelUpBanner] = useState<LevelUpBannerData | null>(null);
  const [disciplineFeedback, setDisciplineFeedback] = useState<DisciplineFeedbackBanner | null>(null);
  const [briefingEvaluations, setBriefingEvaluations] = useState<DailyEvaluation[]>([]);

  const toastTimerRef = useRef<number | null>(null);
  const toastPausedRef = useRef(false);
  const toastRemainingRef = useRef(0);
  const toastStartedAtRef = useRef(0);
  const levelUpTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const lastSeenLogicalDateRef = useRef<DateKey | null>(null);

  const dayCutoffHour: DayCutoffHour = session?.profile.dayCutoffHour ?? 0;
  const runningMinKm = session?.profile.runningMinKm ?? 3.0;
  const simulatorAllowed = session ? isTimeSimulatorAllowed(session.profile, envSimulatorFlag) : false;

  const realToday = useMemo(
    () => getLogicalTodayDateKey(new Date(), dayCutoffHour),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dayCutoffHour, clockTick],
  );

  const clearTimer = (ref: React.MutableRefObject<number | null>) => {
    if (ref.current !== null) {
      window.clearTimeout(ref.current);
      ref.current = null;
    }
  };

  const scheduleToastDismiss = useCallback((durationMs: number) => {
    clearTimer(toastTimerRef);
    toastRemainingRef.current = durationMs;
    toastStartedAtRef.current = Date.now();
    toastPausedRef.current = false;
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, durationMs);
  }, []);

  const showToast = useCallback(
    (next: Omit<ToastMessage, 'id'>) => {
      const duration = next.durationMs ?? (next.undoGoalId ? 5000 : 3400);
      setToast({ ...next, id: makeBannerId(), durationMs: duration });
      scheduleToastDismiss(duration);
    },
    [scheduleToastDismiss],
  );

  const pauseToastTimer = useCallback(() => {
    if (toastPausedRef.current || toastTimerRef.current === null) return;
    const elapsed = Date.now() - toastStartedAtRef.current;
    toastRemainingRef.current = Math.max(800, toastRemainingRef.current - elapsed);
    clearTimer(toastTimerRef);
    toastPausedRef.current = true;
  }, []);

  const resumeToastTimer = useCallback(() => {
    if (!toastPausedRef.current || !toast) return;
    scheduleToastDismiss(toastRemainingRef.current || 2000);
  }, [toast, scheduleToastDismiss]);

  const showLevelUp = useCallback((data: Omit<LevelUpBannerData, 'id'>) => {
    clearTimer(levelUpTimerRef);
    setLevelUpBanner({ ...data, id: makeBannerId() });
    levelUpTimerRef.current = window.setTimeout(() => {
      setLevelUpBanner(null);
    }, 4000);
  }, []);

  const pulseAttribute = useCallback((attrId: string) => {
    clearTimer(highlightTimerRef);
    setHighlightedAttrId(attrId);
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedAttrId(null);
    }, 900);
  }, []);

  const resetUserState = useCallback(() => {
    setAttributes([]);
    setGoals([]);
    setCompletionsToday([]);
    setWeekCompletions([]);
    setDisciplineState(null);
    setEvaluations([]);
    setXpEvents([]);
    setWorkoutSessions([]);
    setExercisePRs([]);
    setRunLogs([]);
    setDataError(null);
    setDisciplineFeedback(null);
    setBriefingEvaluations([]);
    setLevelUpBanner(null);
    setToast(null);
    setActiveTab('hud');
  }, []);

  const loadUserData = useCallback(
    async (
      activeSession: Session,
      runPendingSync = false,
      cutoffOverride?: DayCutoffHour,
    ) => {
      setDataLoading(true);
      setDataError(null);
      try {
        const cutoff = cutoffOverride ?? activeSession.profile.dayCutoffHour ?? 0;
        const allowed = isTimeSimulatorAllowed(activeSession.profile, envSimulatorFlag);
        const todayKey = getLogicalTodayDateKey(new Date(), cutoff);
        lastSeenLogicalDateRef.current = todayKey;

        if (runPendingSync) {
          const synced = await service.syncPendingDays(activeSession.userId, todayKey, allowed);
          if (synced.length > 0) {
            setBriefingEvaluations(synced);
          }
        }

        const state = await provider.discipline.getState(activeSession.userId);
        const effDate = resolveEffectiveDate(state, todayKey, allowed);
        const bounds = getWeekBounds(effDate);

        const [attrs, userGoals, comps, wComps, evals, events, sessions, prs, runs] =
          await Promise.all([
            provider.stats.listAttributes(activeSession.userId),
            provider.goals.listGoals(activeSession.userId, { includeInactive: false }),
            provider.goals.listCompletionsByDate(activeSession.userId, effDate),
            provider.goals.listCompletionsInRange(activeSession.userId, bounds.start, bounds.end),
            provider.discipline.listEvaluations(activeSession.userId, 40),
            provider.history.listXpEvents(activeSession.userId, { limit: 150 }),
            provider.workout.listSessions(activeSession.userId, 100),
            provider.workout.listExercisePRs(activeSession.userId),
            provider.run.listRuns(activeSession.userId, 100),
          ]);

        setDisciplineState(state);
        setAttributes(attrs);
        setGoals(userGoals);
        setCompletionsToday(comps);
        setWeekCompletions(wComps);
        setEvaluations(evals);
        setXpEvents(events);
        setWorkoutSessions(sessions);
        setExercisePRs(prs);
        setRunLogs(runs);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erro ao carregar dados do StatForge.';
        setDataError(msg);
      } finally {
        setDataLoading(false);
      }
    },
    [provider, service, envSimulatorFlag],
  );

  // Initial session bootstrap
  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      try {
        const existing = await provider.auth.getSession();
        if (!active) return;
        setSession(existing);
        if (existing) {
          await loadUserData(existing, true);
        }
      } catch {
        if (active) setSession(null);
      } finally {
        if (active) setAuthLoading(false);
      }
    };
    void bootstrap();

    const unsubscribe = provider.auth.onAuthStateChange((nextSession) => {
      if (!active) return;
      setSession(nextSession);
      if (!nextSession) resetUserState();
    });

    return () => {
      active = false;
      unsubscribe();
      clearTimer(toastTimerRef);
      clearTimer(levelUpTimerRef);
      clearTimer(highlightTimerRef);
    };
  }, [provider, loadUserData, resetUserState]);

  // Automatic rollover detection: visibilitychange + 60s timer + online flush
  useEffect(() => {
    if (!session) return;

    const checkRollover = () => {
      setClockTick((t) => t + 1);
      const nextLogicalToday = getLogicalTodayDateKey(new Date(), session.profile.dayCutoffHour);
      if (
        lastSeenLogicalDateRef.current &&
        nextLogicalToday !== lastSeenLogicalDateRef.current
      ) {
        void loadUserData(session, true);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkRollover();
        void provider.flushSyncQueue?.();
      }
    };

    const handleOnline = () => {
      void provider.flushSyncQueue?.();
    };

    const intervalId = window.setInterval(checkRollover, 60000);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('online', handleOnline);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('online', handleOnline);
    };
  }, [session, provider, loadUserData]);

  const signIn = useCallback(
    async (input: SignInInput) => {
      const next = await provider.auth.signIn(input);
      resetUserState();
      setSession(next);
      await loadUserData(next, true);
    },
    [provider, loadUserData, resetUserState],
  );

  const signUp = useCallback(
    async (input: SignUpInput) => {
      const next = await provider.auth.signUp(input);
      resetUserState();
      setSession(next);
      await loadUserData(next, true);
    },
    [provider, loadUserData, resetUserState],
  );

  const signInDemo = useCallback(async () => {
    const next = await provider.auth.signInDemo();
    resetUserState();
    setSession(next);
    await loadUserData(next, true);
  }, [provider, loadUserData, resetUserState]);

  const signOut = useCallback(async () => {
    await provider.auth.signOut();
    setSession(null);
    resetUserState();
  }, [provider, resetUserState]);

  const updatePreferences = useCallback(
    async (input: { dayCutoffHour?: DayCutoffHour; runningMinKm?: number }) => {
      if (!session) return;
      const updatedProfile = await provider.auth.updateProfilePreferences(session.userId, input);
      const nextSession: Session = { ...session, profile: updatedProfile };
      setSession(nextSession);
      await loadUserData(nextSession, false, updatedProfile.dayCutoffHour);
      showToast({
        tone: 'success',
        title: 'Preferências atualizadas',
      });
    },
    [session, provider, loadUserData, showToast],
  );

  const effectiveDate = useMemo(
    () =>
      disciplineState
        ? resolveEffectiveDate(disciplineState, realToday, simulatorAllowed)
        : realToday,
    [disciplineState, realToday, simulatorAllowed],
  );

  const isDateSimulated = simulatorAllowed && effectiveDate !== realToday;

  const primaryAttributes = useMemo(
    () => attributes.filter((a) => a.kind === 'primary'),
    [attributes],
  );

  const disciplineAttribute = useMemo(
    () => attributes.find((a) => a.slug === 'disciplina') ?? null,
    [attributes],
  );

  const todayGoals = useMemo(
    () => getScheduledGoalsForDate(goals, effectiveDate),
    [goals, effectiveDate],
  );

  const strengthRecentStat = useMemo(
    () => buildStrengthRecentStat(workoutSessions, exercisePRs),
    [workoutSessions, exercisePRs],
  );

  const energyRecentStat = useMemo(
    () => buildEnergyRecentStat(runLogs, effectiveDate),
    [runLogs, effectiveDate],
  );

  const syncStatus: SyncStatusSnapshot = provider.getSyncStatus?.() ?? {
    pendingCount: 0,
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    lastSyncedAt: null,
  };

  const refreshAll = useCallback(async () => {
    if (!session) return;
    await loadUserData(session, false);
  }, [session, loadUserData]);

  const createGoal = useCallback(
    async (input: Omit<CreateGoalInput, 'startDate'> & { startDate?: DateKey }) => {
      if (!session) throw new Error('Sessão expirada.');
      const created = await service.createGoal(session.userId, {
        ...input,
        startDate: input.startDate ?? effectiveDate,
      });
      await loadUserData(session, false);
      showToast({
        tone: 'success',
        title: 'Meta criada com sucesso',
        subtitle:
          created.startDate > effectiveDate
            ? `${created.title} (inicia em ${created.startDate})`
            : `${created.title} (+${created.xpReward} XP base)`,
      });
      return created;
    },
    [session, service, effectiveDate, loadUserData, showToast],
  );

  const updateGoal = useCallback(
    async (goalId: string, input: UpdateGoalInput) => {
      if (!session) throw new Error('Sessão expirada.');
      const updated = await service.updateGoal(session.userId, goalId, input);
      await loadUserData(session, false);
      showToast({
        tone: 'success',
        title: 'Meta atualizada',
        subtitle: updated.title,
      });
      return updated;
    },
    [session, service, loadUserData, showToast],
  );

  const deleteGoal = useCallback(
    async (goalId: string) => {
      if (!session) throw new Error('Sessão expirada.');
      await service.deleteGoal(session.userId, goalId);
      await loadUserData(session, false);
      showToast({
        tone: 'neutral',
        title: 'Meta excluída',
      });
    },
    [session, service, loadUserData, showToast],
  );

  const createAttribute = useCallback(
    async (input: { name: string; colorHex: string; icon: string }) => {
      if (!session) throw new Error('Sessão expirada.');
      const created = await service.createAttribute(session.userId, input);
      await loadUserData(session, false);
      showToast({
        tone: 'success',
        title: `Atributo "${created.name}" criado`,
        subtitle: 'Já disponível em Metas, HUD e Radar.',
        accentColor: created.colorHex,
      });
      return created;
    },
    [session, service, loadUserData, showToast],
  );

  const updateAttribute = useCallback(
    async (
      attributeId: string,
      input: { name?: string; colorHex?: string; icon?: string },
    ) => {
      if (!session) throw new Error('Sessão expirada.');
      const updated = await service.updateAttribute(session.userId, attributeId, input);
      await loadUserData(session, false);
      showToast({
        tone: 'success',
        title: `Atributo "${updated.name}" atualizado`,
        accentColor: updated.colorHex,
      });
      return updated;
    },
    [session, service, loadUserData, showToast],
  );

  const deleteAttribute = useCallback(
    async (attributeId: string) => {
      if (!session) throw new Error('Sessão expirada.');
      await service.deleteAttribute(session.userId, attributeId);
      await loadUserData(session, false);
      showToast({
        tone: 'neutral',
        title: 'Atributo excluído',
        subtitle: 'Metas vinculadas foram removidas.',
      });
    },
    [session, service, loadUserData, showToast],
  );

  const toggleGoal = useCallback(
    async (goalId: string, fromUndo = false) => {
      if (!session) return;
      try {
        const result = await service.toggleGoalCompletion(session.userId, goalId, effectiveDate);
        await loadUserData(session, false);
        pulseAttribute(result.attribute.id);

        if (result.action === 'completed') {
          const bonusParts: string[] = [];
          if (result.bonusPercentApplied > 0) {
            bonusParts.push(`base ${result.baseXp} +${result.bonusPercentApplied}% Disc.`);
          } else {
            bonusParts.push('XP base aplicado');
          }
          if (result.weeklyBalanceAwarded) {
            bonusParts.push('Bônus Equilíbrio +50 XP na Disciplina!');
          }
          showToast({
            tone: 'xp',
            title: `+${result.deltaXp} XP em ${result.attribute.name}`,
            subtitle: bonusParts.join(' • '),
            accentColor: result.attribute.colorHex,
            undoGoalId: fromUndo ? undefined : goalId,
            undoDateKey: fromUndo ? undefined : effectiveDate,
            durationMs: fromUndo ? 3000 : 5000,
          });
          if (result.leveledUp) {
            showLevelUp({
              attributeName: result.attribute.name,
              attributeSlug: result.attribute.slug,
              newLevel: result.levelAfter,
            });
          }
        } else {
          showToast({
            tone: 'neutral',
            title: `Meta desmarcada (${result.deltaXp} XP)`,
            subtitle: result.goal.title,
            undoGoalId: fromUndo ? undefined : goalId,
            undoDateKey: fromUndo ? undefined : effectiveDate,
            durationMs: fromUndo ? 3000 : 5000,
          });
        }
      } catch (err) {
        showToast({
          tone: 'error',
          title: 'Não foi possível atualizar a meta',
          subtitle: err instanceof Error ? err.message : 'Tente novamente.',
        });
      }
    },
    [session, service, effectiveDate, loadUserData, pulseAttribute, showToast, showLevelUp],
  );

  const triggerToastUndo = useCallback(async () => {
    if (!toast?.undoGoalId || !toast?.undoDateKey) return;
    if (toast.undoDateKey !== effectiveDate) {
      showToast({
        tone: 'error',
        title: 'Dia encerrado — não é possível desfazer',
      });
      return;
    }
    const targetId = toast.undoGoalId;
    setToast(null);
    clearTimer(toastTimerRef);
    await toggleGoal(targetId, true);
  }, [toast, effectiveDate, showToast, toggleGoal]);

  const closeCurrentDayAndAdvance = useCallback(async () => {
    if (!session) throw new Error('Sessão expirada.');
    const outcome = await service.closeCurrentDayAndAdvance(
      session.userId,
      realToday,
      simulatorAllowed,
    );
    await loadUserData(session, false);

    const { evaluation } = outcome;
    let headline = '';
    let detail = '';

    if (evaluation.status === 'completed') {
      headline = `Dia cumprido! Streak: ${evaluation.streakAfter} dia(s)`;
      detail = `Disciplina +${evaluation.disciplineXpDelta} XP • Bônus ativo: +${evaluation.bonusPercentAfter}% XP.`;
    } else if (evaluation.status === 'shielded') {
      headline = 'Escudo de Disciplina consumido!';
      detail = `Streak (${evaluation.streakAfter}d), XP da Disciplina e atributos (-30%) foram protegidos em ${evaluation.evaluationDate}.`;
    } else if (evaluation.status === 'rest') {
      headline = 'Descanso neutro registrado';
      detail = `Nenhuma meta agendada em ${evaluation.evaluationDate}. Streak mantido em ${evaluation.streakAfter} dia(s).`;
    } else {
      const loss = Math.abs(evaluation.disciplineXpDelta);
      const attrSummary = evaluation.attributePenalties
        .filter((p) => p.deltaXp < 0)
        .map(
          (p) =>
            `${p.attributeName} ${p.deltaXp} XP${p.demoted ? ` (caiu p/ NV ${p.levelAfter})` : ''}`,
        )
        .join(' • ');
      headline = 'Queda de Disciplina — streak zerado';
      detail = `Disciplina -${loss} XP (${evaluation.completedGoalsCount}/${evaluation.scheduledGoalsCount}).${attrSummary ? ` Atributos: ${attrSummary}.` : ''}`;
    }

    setDisciplineFeedback({
      id: makeBannerId(),
      evaluation,
      headline,
      detail,
    });

    if (outcome.leveledUp) {
      showLevelUp({
        attributeName: 'Disciplina',
        attributeSlug: 'disciplina',
        newLevel: outcome.disciplineAttribute.level,
      });
    }

    return evaluation;
  }, [session, service, realToday, simulatorAllowed, loadUserData, showLevelUp]);

  const resetSimulatedDate = useCallback(async () => {
    if (!session) return;
    const res = await service.resetSimulatedDate(session.userId, realToday);
    await loadUserData(session, false);
    const totalPurged = res.purgedEvaluations + res.purgedCompletions + res.purgedEvents;
    showToast({
      tone: 'neutral',
      title: 'Data restaurada para hoje',
      subtitle:
        totalPurged > 0
          ? `${res.purgedEvaluations} avaliação(ões) futura(s) expurgada(s).`
          : `Calendário real ativo (${realToday}).`,
    });
  }, [session, service, realToday, loadUserData, showToast]);

  const resetDemoAccount = useCallback(async () => {
    if (!provider.auth.resetDemoAccount) {
      throw new Error('Reset disponível apenas no Modo Local Demo.');
    }
    const next = await provider.auth.resetDemoAccount();
    resetUserState();
    setSession(next);
    await loadUserData(next, false);
    showToast({
      tone: 'success',
      title: 'Conta Demo reiniciada',
      subtitle: 'Metas, treinos e corridas voltaram ao estado inicial.',
    });
  }, [provider, resetUserState, loadUserData, showToast]);

  // Independent Marco 2 actions (never mutate goals, attributes, discipline or history)
  const createWorkoutSession = useCallback(
    async (input: CreateWorkoutSessionInput) => {
      if (!session) throw new Error('Sessão expirada.');
      const created = await service.createWorkoutSession(session.userId, input);
      const sessions = await provider.workout.listSessions(session.userId, 100);
      setWorkoutSessions(sessions);
      showToast({
        tone: 'success',
        title: 'Treino registrado (diário livre)',
        subtitle: `${created.title} • ${created.entries.length} exercício(s) — sem alterar XP/metas.`,
      });
      return created;
    },
    [session, service, provider, showToast],
  );

  const updateWorkoutSession = useCallback(
    async (sessionId: string, input: UpdateWorkoutSessionInput) => {
      if (!session) throw new Error('Sessão expirada.');
      const updated = await service.updateWorkoutSession(session.userId, sessionId, input);
      const sessions = await provider.workout.listSessions(session.userId, 100);
      setWorkoutSessions(sessions);
      showToast({
        tone: 'success',
        title: 'Treino atualizado (diário livre)',
        subtitle: `${updated.title} • ${updated.entries.length} exercício(s) — sem alterar XP/metas.`,
      });
      return updated;
    },
    [session, service, provider, showToast],
  );

  const deleteWorkoutSession = useCallback(
    async (sessionId: string) => {
      if (!session) return;
      await service.deleteWorkoutSession(session.userId, sessionId);
      const sessions = await provider.workout.listSessions(session.userId, 100);
      setWorkoutSessions(sessions);
      showToast({ tone: 'neutral', title: 'Sessão de treino excluída' });
    },
    [session, service, provider, showToast],
  );

  const upsertExercisePR = useCallback(
    async (input: UpsertExercisePRInput) => {
      if (!session) throw new Error('Sessão expirada.');
      const saved = await service.upsertExercisePR(session.userId, input);
      const prs = await provider.workout.listExercisePRs(session.userId);
      setExercisePRs(prs);
      showToast({
        tone: 'success',
        title: 'PR atualizado (diário livre)',
        subtitle:
          saved.mode === 'weight'
            ? `${saved.exerciseName}: ${saved.prValue} kg${saved.prReps ? ` × ${saved.prReps}` : ''} — sem alterar XP/metas.`
            : `${saved.exerciseName}: ${saved.prValue} reps — sem alterar XP/metas.`,
      });
      return saved;
    },
    [session, service, provider, showToast],
  );

  const deleteExercisePR = useCallback(
    async (exerciseKey: string, mode: ExerciseMode) => {
      if (!session) return;
      await service.deleteExercisePR(session.userId, exerciseKey, mode);
      const prs = await provider.workout.listExercisePRs(session.userId);
      setExercisePRs(prs);
      showToast({
        tone: 'neutral',
        title: 'PR manual removido',
        subtitle: 'Voltando a exibir o maior valor das sessões.',
      });
    },
    [session, service, provider, showToast],
  );

  const createRunLog = useCallback(
    async (input: {
      runDate: DateKey;
      distanceKm: number;
      durationMinutes: number;
      notes?: string | null;
    }) => {
      if (!session) throw new Error('Sessão expirada.');
      const created = await service.createRunLog(session.userId, {
        ...input,
        minTargetKmSnapshot: session.profile.runningMinKm,
      });
      const logs = await provider.run.listRuns(session.userId, 100);
      setRunLogs(logs);
      showToast({
        tone: 'success',
        title: 'Corrida registrada (diário livre)',
        subtitle: created.metMinTarget
          ? `${created.distanceKm} km — meta mínima batida! (sem alterar XP/metas)`
          : `${created.distanceKm} km registrados (sem alterar XP/metas).`,
      });
      return created;
    },
    [session, service, provider, showToast],
  );

  const deleteRunLog = useCallback(
    async (runId: string) => {
      if (!session) return;
      await service.deleteRunLog(session.userId, runId);
      const logs = await provider.run.listRuns(session.userId, 100);
      setRunLogs(logs);
      showToast({ tone: 'neutral', title: 'Corrida excluída' });
    },
    [session, service, provider, showToast],
  );

  const exportBackup = useCallback(async () => {
    if (!session || !provider.backup) {
      throw new Error('Backup JSON disponível apenas no Modo Local.');
    }
    return provider.backup.exportUserBackup(session.userId);
  }, [session, provider]);

  const importBackup = useCallback(
    async (payload: unknown) => {
      if (!session || !provider.backup) {
        throw new Error('Backup JSON disponível apenas no Modo Local.');
      }
      await provider.backup.importUserBackup(session.userId, payload);
      const refreshedSession = await provider.auth.getSession();
      if (refreshedSession) {
        setSession(refreshedSession);
        await loadUserData(refreshedSession, false, refreshedSession.profile.dayCutoffHour);
      }
      showToast({
        tone: 'success',
        title: 'Backup restaurado com sucesso',
        subtitle: 'Dados importados exclusivamente para esta conta.',
      });
    },
    [session, provider, loadUserData, showToast],
  );

  const value = useMemo<StatForgeContextValue>(
    () => ({
      mode: provider.mode,
      authLoading,
      dataLoading,
      dataError,
      session,
      activeTab,
      setActiveTab,
      simulatorAllowed,
      isDateSimulated,
      dayCutoffHour,
      runningMinKm,
      realToday,
      effectiveDate,
      syncStatus,
      attributes,
      primaryAttributes,
      disciplineAttribute,
      goals,
      todayGoals,
      completionsToday,
      weekCompletions,
      disciplineState,
      evaluations,
      xpEvents,
      highlightedAttrId,
      workoutSessions,
      exercisePRs,
      runLogs,
      strengthRecentStat,
      energyRecentStat,
      toast,
      dismissToast: () => {
        clearTimer(toastTimerRef);
        setToast(null);
      },
      pauseToastTimer,
      resumeToastTimer,
      triggerToastUndo,
      levelUpBanner,
      dismissLevelUp: () => setLevelUpBanner(null),
      systemOverlay,
      soundEnabled: feedbackPrefs.soundEnabled,
      motionMode: feedbackPrefs.motionMode,
      toggleSound,
      testSound,
      setMotionMode,
      disciplineFeedback,
      dismissDisciplineFeedback: () => setDisciplineFeedback(null),
      briefingEvaluations,
      dismissBriefing: () => setBriefingEvaluations([]),
      signIn,
      signUp,
      signInDemo,
      signOut,
      updatePreferences,
      refreshAll,
      createGoal,
      updateGoal,
      deleteGoal,
      toggleGoal,
      createAttribute,
      updateAttribute,
      deleteAttribute,
      closeCurrentDayAndAdvance,
      resetSimulatedDate,
      resetDemoAccount,
      createWorkoutSession,
      updateWorkoutSession,
      deleteWorkoutSession,
      upsertExercisePR,
      deleteExercisePR,
      createRunLog,
      deleteRunLog,
      canUseBackup: Boolean(provider.backup),
      exportBackup,
      importBackup,
    }),
    [
      provider,
      authLoading,
      dataLoading,
      dataError,
      session,
      activeTab,
      simulatorAllowed,
      isDateSimulated,
      dayCutoffHour,
      runningMinKm,
      realToday,
      effectiveDate,
      syncStatus,
      attributes,
      primaryAttributes,
      disciplineAttribute,
      goals,
      todayGoals,
      completionsToday,
      weekCompletions,
      disciplineState,
      evaluations,
      xpEvents,
      highlightedAttrId,
      workoutSessions,
      exercisePRs,
      runLogs,
      strengthRecentStat,
      energyRecentStat,
      toast,
      pauseToastTimer,
      resumeToastTimer,
      triggerToastUndo,
      levelUpBanner,
      systemOverlay,
      feedbackPrefs,
      toggleSound,
      testSound,
      setMotionMode,
      setActiveTab,
      disciplineFeedback,
      briefingEvaluations,
      signIn,
      signUp,
      signInDemo,
      signOut,
      updatePreferences,
      refreshAll,
      createGoal,
      updateGoal,
      deleteGoal,
      toggleGoal,
      createAttribute,
      updateAttribute,
      deleteAttribute,
      closeCurrentDayAndAdvance,
      resetSimulatedDate,
      resetDemoAccount,
      createWorkoutSession,
      updateWorkoutSession,
      deleteWorkoutSession,
      upsertExercisePR,
      deleteExercisePR,
      createRunLog,
      deleteRunLog,
      exportBackup,
      importBackup,
    ],
  );

  return <StatForgeContext.Provider value={value}>{children}</StatForgeContext.Provider>;
}

export function useStatForge(): StatForgeContextValue {
  const ctx = useContext(StatForgeContext);
  if (!ctx) {
    throw new Error('useStatForge deve ser usado dentro de StatForgeProvider.');
  }
  return ctx;
}
