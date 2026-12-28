import type {
  Attribute,
  CreateGoalInput,
  DailyEvaluation,
  DateKey,
  DisciplineState,
  ExerciseMode,
  ExercisePersonalRecord,
  Goal,
  GoalCompletion,
  RunLog,
  UpdateGoalInput,
  UpsertExercisePRInput,
  WorkoutSessionWithEntries,
} from '../entities';
import type {
  AppDataProvider,
  CreateWorkoutSessionInput,
  UpdateWorkoutSessionInput,
} from '../repositories';
import {
  addDays,
  applyDisciplineBonus,
  calculateLevelProgress,
  calculatePaceSecPerKm,
  clampTotalXp,
  compareDateKeys,
  evaluateDisciplineDay,
  evaluateWeeklyBalance,
  getWeekBounds,
  GOAL_XP_MAX,
  GOAL_XP_MIN,
  listDateKeysBetween,
  MAX_AUTO_SHIELDS_PER_SYNC,
  MAX_OFFLINE_ATTRIBUTE_PENALTIES,
  normalizeScheduledDays,
  resolveEffectiveDate,
  WEEKLY_BALANCE_BONUS_XP,
} from '../rules';

export interface ToggleGoalResult {
  action: 'completed' | 'undone';
  goal: Goal;
  attribute: Attribute;
  completion: GoalCompletion;
  deltaXp: number;
  baseXp: number;
  bonusPercentApplied: number;
  leveledUp: boolean;
  levelBefore: number;
  levelAfter: number;
  weeklyBalanceAwarded: boolean;
}

export interface CloseDayResult {
  evaluation: DailyEvaluation;
  disciplineState: DisciplineState;
  disciplineAttribute: Attribute;
  previousDate: DateKey;
  nextDate: DateKey;
  leveledUp: boolean;
}

export interface ResetSimulatedDateResult {
  disciplineState: DisciplineState;
  purgedEvaluations: number;
  purgedCompletions: number;
  purgedEvents: number;
}

export class StatForgeService {
  constructor(private readonly provider: AppDataProvider) {}

  private validateGoalInput(input: {
    title?: string;
    xpReward?: number;
    scheduledDays?: readonly number[];
  }): void {
    if (input.title !== undefined) {
      const trimmed = input.title.trim();
      if (trimmed.length < 2 || trimmed.length > 100) {
        throw new Error('O título da meta deve ter entre 2 e 100 caracteres.');
      }
    }
    if (input.xpReward !== undefined) {
      if (
        !Number.isInteger(input.xpReward) ||
        input.xpReward < GOAL_XP_MIN ||
        input.xpReward > GOAL_XP_MAX
      ) {
        throw new Error(
          `O XP base deve ser um número inteiro entre ${GOAL_XP_MIN} e ${GOAL_XP_MAX}.`,
        );
      }
    }
    if (input.scheduledDays !== undefined) {
      if (input.scheduledDays.length === 0) {
        throw new Error('Selecione pelo menos um dia da semana para a meta.');
      }
    }
  }

  async createGoal(userId: string, input: CreateGoalInput): Promise<Goal> {
    this.validateGoalInput(input);
    const attribute = await this.provider.stats.getAttributeById(userId, input.attributeId);
    if (!attribute) {
      throw new Error('Atributo alvo não encontrado.');
    }
    const normalizedDays = normalizeScheduledDays(input.scheduledDays);
    if (normalizedDays.length === 0) {
      throw new Error('Selecione pelo menos um dia da semana válido.');
    }
    return this.provider.goals.createGoal(userId, {
      ...input,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      scheduledDays: normalizedDays,
    });
  }

  async updateGoal(userId: string, goalId: string, input: UpdateGoalInput): Promise<Goal> {
    this.validateGoalInput(input);
    if (input.attributeId !== undefined) {
      const attribute = await this.provider.stats.getAttributeById(userId, input.attributeId);
      if (!attribute) {
        throw new Error('Atributo alvo não encontrado.');
      }
    }
    const payload: UpdateGoalInput = { ...input };
    if (payload.title !== undefined) {
      payload.title = payload.title.trim();
    }
    if (payload.description !== undefined) {
      payload.description = payload.description?.trim() || null;
    }
    if (payload.scheduledDays !== undefined) {
      const normalizedDays = normalizeScheduledDays(payload.scheduledDays);
      if (normalizedDays.length === 0) {
        throw new Error('Selecione pelo menos um dia da semana válido.');
      }
      payload.scheduledDays = normalizedDays;
    }
    return this.provider.goals.updateGoal(userId, goalId, payload);
  }

  async deleteGoal(userId: string, goalId: string): Promise<void> {
    return this.provider.goals.deleteGoal(userId, goalId);
  }

  async toggleGoalCompletion(
    userId: string,
    goalId: string,
    dateKey: DateKey,
  ): Promise<ToggleGoalResult> {
    const existingEvaluation = await this.provider.discipline.getEvaluationByDate(userId, dateKey);
    if (existingEvaluation) {
      throw new Error(
        `O dia ${dateKey} já foi fechado e avaliado. Não é possível alterar check-ins retroativamente.`,
      );
    }

    const goal = await this.provider.goals.getGoalById(userId, goalId);
    if (!goal) {
      throw new Error('Meta não encontrada.');
    }

    const attribute = await this.provider.stats.getAttributeById(userId, goal.attributeId);
    if (!attribute) {
      throw new Error('Atributo vinculado à meta não encontrado.');
    }

    const completions = await this.provider.goals.listCompletionsByDate(userId, dateKey);
    const existing = completions.find((c) => c.goalId === goalId);

    if (existing) {
      const deleted = await this.provider.goals.deleteCompletion(userId, goalId, dateKey);
      const reverted = deleted ?? existing;
      const levelBefore = attribute.level;
      const totalXpAfter = clampTotalXp(attribute.totalXp, -reverted.awardedXp);
      const progress = calculateLevelProgress(totalXpAfter);
      const updatedAttr = await this.provider.stats.updateAttributeProgress(
        userId,
        attribute.id,
        progress.totalXp,
        progress.level,
      );

      await this.provider.history.appendXpEvent(userId, {
        attributeId: attribute.id,
        source: 'goal_undo',
        sourceId: reverted.id,
        baseXp: reverted.baseXp,
        bonusPercent: reverted.bonusPercentApplied,
        deltaXp: -reverted.awardedXp,
        totalXpAfter: progress.totalXp,
        levelBefore,
        levelAfter: progress.level,
        eventDate: dateKey,
        note: `Meta desmarcada: ${goal.title}`,
      });

      return {
        action: 'undone',
        goal,
        attribute: updatedAttr,
        completion: reverted,
        deltaXp: -reverted.awardedXp,
        baseXp: reverted.baseXp,
        bonusPercentApplied: reverted.bonusPercentApplied,
        leveledUp: false,
        levelBefore,
        levelAfter: progress.level,
        weeklyBalanceAwarded: false,
      };
    }

    const disciplineState = await this.provider.discipline.getState(userId);
    const bonusPercent = attribute.kind === 'primary' ? disciplineState.bonusPercent : 0;
    const awardedXp = applyDisciplineBonus(goal.xpReward, bonusPercent);

    const completion = await this.provider.goals.createCompletion(userId, {
      goalId: goal.id,
      attributeId: attribute.id,
      completedDate: dateKey,
      baseXp: goal.xpReward,
      bonusPercentApplied: bonusPercent,
      awardedXp,
    });

    const levelBefore = attribute.level;
    const totalXpAfter = clampTotalXp(attribute.totalXp, awardedXp);
    const progress = calculateLevelProgress(totalXpAfter);
    const updatedAttr = await this.provider.stats.updateAttributeProgress(
      userId,
      attribute.id,
      progress.totalXp,
      progress.level,
    );

    await this.provider.history.appendXpEvent(userId, {
      attributeId: attribute.id,
      source: 'goal_completion',
      sourceId: completion.id,
      baseXp: goal.xpReward,
      bonusPercent,
      deltaXp: awardedXp,
      totalXpAfter: progress.totalXp,
      levelBefore,
      levelAfter: progress.level,
      eventDate: dateKey,
      note: `Meta concluída: ${goal.title}`,
    });

    // Weekly Balance Bonus (+50 XP in Disciplina when all 3 primary attrs active in ISO week)
    let weeklyBalanceAwarded = false;
    const bounds = getWeekBounds(dateKey);
    const [allAttrs, weekCompletions] = await Promise.all([
      this.provider.stats.listAttributes(userId),
      this.provider.goals.listCompletionsInRange(userId, bounds.start, bounds.end),
    ]);
    const primaryAttrs = allAttrs.filter((a) => a.kind === 'primary');
    const balance = evaluateWeeklyBalance({
      dateKey,
      primaryAttributes: primaryAttrs,
      completions: weekCompletions,
      lastWeeklyBalanceAwardWeek: disciplineState.lastWeeklyBalanceAwardWeek,
    });

    if (balance.eligibleToAward) {
      const discAttr = allAttrs.find((a) => a.slug === 'disciplina');
      if (discAttr) {
        const discBefore = discAttr.level;
        const discProgress = calculateLevelProgress(
          clampTotalXp(discAttr.totalXp, WEEKLY_BALANCE_BONUS_XP),
        );
        await this.provider.stats.updateAttributeProgress(
          userId,
          discAttr.id,
          discProgress.totalXp,
          discProgress.level,
        );
        await this.provider.history.appendXpEvent(userId, {
          attributeId: discAttr.id,
          source: 'weekly_balance_bonus',
          sourceId: null,
          baseXp: WEEKLY_BALANCE_BONUS_XP,
          bonusPercent: 0,
          deltaXp: WEEKLY_BALANCE_BONUS_XP,
          totalXpAfter: discProgress.totalXp,
          levelBefore: discBefore,
          levelAfter: discProgress.level,
          eventDate: dateKey,
          note: `Bônus de Equilíbrio Semanal (${balance.weekKey})`,
        });
        await this.provider.discipline.saveState(userId, {
          currentStreak: disciplineState.currentStreak,
          bestStreak: disciplineState.bestStreak,
          bonusPercent: disciplineState.bonusPercent,
          streakShields: disciplineState.streakShields,
          lastWeeklyBalanceAwardWeek: balance.weekKey,
          lastEvaluatedDate: disciplineState.lastEvaluatedDate,
          simulatedDate: disciplineState.simulatedDate,
        });
        weeklyBalanceAwarded = true;
      }
    }

    return {
      action: 'completed',
      goal,
      attribute: updatedAttr,
      completion,
      deltaXp: awardedXp,
      baseXp: goal.xpReward,
      bonusPercentApplied: bonusPercent,
      leveledUp: progress.level > levelBefore,
      levelBefore,
      levelAfter: progress.level,
      weeklyBalanceAwarded,
    };
  }

  async evaluateDay(
    userId: string,
    dateKey: DateKey,
    options?: {
      simulatedDate?: DateKey | null;
      allowShieldConsumption?: boolean;
      offlinePenaltyCounts?: Record<string, number>;
      maxOfflinePenalties?: number;
      logicalRealToday?: DateKey;
      simulatorAllowed?: boolean;
    },
  ): Promise<{
    evaluation: DailyEvaluation;
    disciplineState: DisciplineState;
    disciplineAttribute: Attribute;
    leveledUp: boolean;
    alreadyEvaluated: boolean;
  }> {
    if (
      options?.simulatorAllowed === false &&
      options?.logicalRealToday &&
      compareDateKeys(dateKey, options.logicalRealToday) >= 0
    ) {
      throw new Error('Contas reais não podem avaliar o dia atual antecipadamente nem datas futuras.');
    }

    const existing = await this.provider.discipline.getEvaluationByDate(userId, dateKey);
    const currentState = await this.provider.discipline.getState(userId);
    const allAttrs = await this.provider.stats.listAttributes(userId);
    const disciplineAttr = allAttrs.find((a) => a.slug === 'disciplina');
    if (!disciplineAttr) {
      throw new Error('Atributo Disciplina não encontrado para este usuário.');
    }

    if (existing) {
      return {
        evaluation: existing,
        disciplineState: currentState,
        disciplineAttribute: disciplineAttr,
        leveledUp: false,
        alreadyEvaluated: true,
      };
    }

    const primaryAttrs = allAttrs.filter((a) => a.kind === 'primary');
    const goals = await this.provider.goals.listGoals(userId, { includeInactive: false });
    const completions = await this.provider.goals.listCompletionsByDate(userId, dateKey);

    const result = evaluateDisciplineDay({
      evaluationDate: dateKey,
      goals,
      completions,
      currentStreak: currentState.currentStreak,
      bestStreak: currentState.bestStreak,
      disciplineTotalXp: disciplineAttr.totalXp,
      streakShields: currentState.streakShields,
      allowShieldConsumption: options?.allowShieldConsumption ?? true,
      primaryAttributes: primaryAttrs,
      offlinePenaltyCounts: options?.offlinePenaltyCounts,
      maxOfflinePenalties: options?.maxOfflinePenalties ?? MAX_OFFLINE_ATTRIBUTE_PENALTIES,
    });

    const evaluation = await this.provider.discipline.createEvaluation(userId, {
      evaluationDate: result.evaluationDate,
      status: result.status,
      scheduledGoalsCount: result.scheduledGoalsCount,
      completedGoalsCount: result.completedGoalsCount,
      streakBefore: result.streakBefore,
      streakAfter: result.streakAfter,
      bonusPercentAfter: result.bonusPercentAfter,
      disciplineXpDelta: result.disciplineXpDelta,
      shieldUsed: result.shieldUsed,
      attributePenalties: result.attributePenalties,
    });

    // Apply Discipline XP change
    const levelBefore = disciplineAttr.level;
    const discProgress = calculateLevelProgress(result.disciplineTotalXpAfter);
    const updatedDiscAttr = await this.provider.stats.updateAttributeProgress(
      userId,
      disciplineAttr.id,
      discProgress.totalXp,
      discProgress.level,
    );

    if (result.disciplineXpDelta !== 0) {
      const isSuccess = result.status === 'completed';
      await this.provider.history.appendXpEvent(userId, {
        attributeId: disciplineAttr.id,
        source: isSuccess ? 'discipline_daily_success' : 'discipline_daily_penalty',
        sourceId: evaluation.id,
        baseXp: result.disciplineXpDelta,
        bonusPercent: 0,
        deltaXp: result.disciplineXpDelta,
        totalXpAfter: discProgress.totalXp,
        levelBefore,
        levelAfter: discProgress.level,
        eventDate: dateKey,
        note: isSuccess
          ? `Dia cumprido (${result.completedGoalsCount}/${result.scheduledGoalsCount}) • Streak ${result.streakAfter}d`
          : `Dia falhado (${result.completedGoalsCount}/${result.scheduledGoalsCount}) • Streak zerado`,
      });
    }

    // Apply Hardcore -30% penalties on primary attributes (0/N completed, floor 0 XP, allows demotion)
    for (const pen of result.attributePenalties) {
      if (pen.deltaXp < 0) {
        const attr = primaryAttrs.find((a) => a.id === pen.attributeId);
        if (!attr) continue;
        const newXp = clampTotalXp(attr.totalXp, pen.deltaXp);
        const progress = calculateLevelProgress(newXp);
        await this.provider.stats.updateAttributeProgress(
          userId,
          attr.id,
          progress.totalXp,
          progress.level,
        );
        const demotionNote = pen.demoted
          ? ` • Rebaixado p/ NV ${progress.level}`
          : '';
        await this.provider.history.appendXpEvent(userId, {
          attributeId: attr.id,
          source: 'attribute_daily_penalty',
          sourceId: evaluation.id,
          baseXp: pen.deltaXp,
          bonusPercent: 0,
          deltaXp: pen.deltaXp,
          totalXpAfter: progress.totalXp,
          levelBefore: pen.levelBefore,
          levelAfter: progress.level,
          eventDate: dateKey,
          note: `Queda -30%: 0/${pen.scheduledCount} metas em ${pen.attributeName}${demotionNote}`,
        });
      }
    }

    const nextLastEvaluated =
      currentState.lastEvaluatedDate === null ||
      compareDateKeys(dateKey, currentState.lastEvaluatedDate) > 0
        ? dateKey
        : currentState.lastEvaluatedDate;

    const updatedState = await this.provider.discipline.saveState(userId, {
      currentStreak: result.streakAfter,
      bestStreak: result.bestStreakAfter,
      bonusPercent: result.bonusPercentAfter,
      streakShields: result.streakShieldsAfter,
      lastWeeklyBalanceAwardWeek: currentState.lastWeeklyBalanceAwardWeek,
      lastEvaluatedDate: nextLastEvaluated,
      simulatedDate:
        options?.simulatedDate !== undefined
          ? options.simulatedDate
          : currentState.simulatedDate,
    });

    return {
      evaluation,
      disciplineState: updatedState,
      disciplineAttribute: updatedDiscAttr,
      leveledUp: discProgress.level > levelBefore,
      alreadyEvaluated: false,
    };
  }

  async syncPendingDays(
    userId: string,
    logicalRealToday: DateKey,
    simulatorAllowed: boolean,
  ): Promise<DailyEvaluation[]> {
    const state = await this.provider.discipline.getState(userId);
    const effectiveToday = resolveEffectiveDate(state, logicalRealToday, simulatorAllowed);
    const yesterday = addDays(effectiveToday, -1);

    if (state.lastEvaluatedDate === null) {
      await this.provider.discipline.saveState(userId, {
        currentStreak: state.currentStreak,
        bestStreak: state.bestStreak,
        bonusPercent: state.bonusPercent,
        streakShields: state.streakShields,
        lastWeeklyBalanceAwardWeek: state.lastWeeklyBalanceAwardWeek,
        lastEvaluatedDate: yesterday,
        simulatedDate: simulatorAllowed ? state.simulatedDate : null,
      });
      return [];
    }

    if (compareDateKeys(state.lastEvaluatedDate, yesterday) >= 0) {
      return [];
    }

    const pendingDates = listDateKeysBetween(
      addDays(state.lastEvaluatedDate, 1),
      yesterday,
      90,
    );

    const created: DailyEvaluation[] = [];
    const offlinePenaltyCounts: Record<string, number> = {};
    let shieldsConsumed = 0;

    for (const dateKey of pendingDates) {
      const outcome = await this.evaluateDay(userId, dateKey, {
        allowShieldConsumption: shieldsConsumed < MAX_AUTO_SHIELDS_PER_SYNC,
        offlinePenaltyCounts,
        maxOfflinePenalties: MAX_OFFLINE_ATTRIBUTE_PENALTIES,
        logicalRealToday,
        simulatorAllowed,
      });
      if (!outcome.alreadyEvaluated) {
        created.push(outcome.evaluation);
        if (outcome.evaluation.shieldUsed) {
          shieldsConsumed += 1;
        }
        for (const pen of outcome.evaluation.attributePenalties) {
          if (pen.deltaXp < 0) {
            offlinePenaltyCounts[pen.attributeId] =
              (offlinePenaltyCounts[pen.attributeId] ?? 0) + 1;
          }
        }
      }
    }
    return created;
  }

  async closeCurrentDayAndAdvance(
    userId: string,
    logicalRealToday: DateKey,
    simulatorAllowed: boolean,
  ): Promise<CloseDayResult> {
    if (!simulatorAllowed) {
      throw new Error(
        'Avanço manual de dias está disponível apenas no SANDBOX DEMO / modo de simulação.',
      );
    }

    const state = await this.provider.discipline.getState(userId);
    const currentDate = resolveEffectiveDate(state, logicalRealToday, true);
    const nextDate = addDays(currentDate, 1);

    const outcome = await this.evaluateDay(userId, currentDate, {
      simulatedDate: nextDate,
      allowShieldConsumption: true,
      logicalRealToday,
      simulatorAllowed: true,
    });

    return {
      evaluation: outcome.evaluation,
      disciplineState: outcome.disciplineState,
      disciplineAttribute: outcome.disciplineAttribute,
      previousDate: currentDate,
      nextDate,
      leveledUp: outcome.leveledUp,
    };
  }

  async resetSimulatedDate(
    userId: string,
    logicalRealToday: DateKey,
  ): Promise<ResetSimulatedDateResult> {
    // Capture future XP events BEFORE purging so attribute XP stays consistent
    const allEvents = await this.provider.history.listXpEvents(userId, { limit: 500 });
    const futureEvents = allEvents.filter((ev) => compareDateKeys(ev.eventDate, logicalRealToday) > 0);
    const deltaToRevertByAttr = new Map<string, number>();
    for (const ev of futureEvents) {
      deltaToRevertByAttr.set(
        ev.attributeId,
        (deltaToRevertByAttr.get(ev.attributeId) ?? 0) + ev.deltaXp,
      );
    }

    if (deltaToRevertByAttr.size > 0) {
      const attrs = await this.provider.stats.listAttributes(userId);
      for (const attr of attrs) {
        const futureDelta = deltaToRevertByAttr.get(attr.id);
        if (!futureDelta) continue;
        const revertedXp = clampTotalXp(attr.totalXp, -futureDelta);
        const progress = calculateLevelProgress(revertedXp);
        await this.provider.stats.updateAttributeProgress(
          userId,
          attr.id,
          progress.totalXp,
          progress.level,
        );
      }
    }

    const [purgedEvaluations, purgedCompletions, purgedEvents] = await Promise.all([
      this.provider.discipline.purgeFutureEvaluations(userId, logicalRealToday),
      this.provider.goals.purgeFutureCompletions(userId, logicalRealToday),
      this.provider.history.purgeFutureEvents(userId, logicalRealToday),
    ]);

    const state = await this.provider.discipline.getState(userId);
    const yesterday = addDays(logicalRealToday, -1);
    const remainingEvals = await this.provider.discipline.listEvaluations(userId, 1);
    const latestRemaining = remainingEvals[0];

    const disciplineState = await this.provider.discipline.saveState(userId, {
      currentStreak: latestRemaining ? latestRemaining.streakAfter : state.currentStreak,
      bestStreak: state.bestStreak,
      bonusPercent: latestRemaining ? latestRemaining.bonusPercentAfter : state.bonusPercent,
      streakShields: state.streakShields,
      lastWeeklyBalanceAwardWeek: state.lastWeeklyBalanceAwardWeek,
      lastEvaluatedDate: latestRemaining ? latestRemaining.evaluationDate : yesterday,
      simulatedDate: null,
    });

    return {
      disciplineState,
      purgedEvaluations,
      purgedCompletions,
      purgedEvents,
    };
  }

  // ---------------------------------------------------------------------------
  // Academia / Treino (100% DESVINCULADO de Metas, XP e Disciplina!)
  // ---------------------------------------------------------------------------
  private normalizeWorkoutSessionInput(
    input: CreateWorkoutSessionInput | UpdateWorkoutSessionInput,
  ): CreateWorkoutSessionInput {
    const title = input.title.trim();
    if (title.length < 2 || title.length > 80) {
      throw new Error('O nome do treino deve ter entre 2 e 80 caracteres.');
    }
    if (input.entries.length === 0) {
      throw new Error('Adicione pelo menos um exercício ao treino.');
    }
    const normalizedEntries = input.entries.map((entry, idx) => {
      const exerciseName = entry.exerciseName.trim();
      if (exerciseName.length < 2 || exerciseName.length > 80) {
        throw new Error('O nome de cada exercício deve ter entre 2 e 80 caracteres.');
      }
      if (!Number.isInteger(entry.sets) || entry.sets < 1 || entry.sets > 50) {
        throw new Error(`Séries inválidas para "${exerciseName}" (1–50).`);
      }
      if (!Number.isInteger(entry.reps) || entry.reps < 1 || entry.reps > 1000) {
        throw new Error(`Repetições inválidas para "${exerciseName}" (1–1000).`);
      }
      if (entry.mode === 'weight') {
        const w = Number(entry.weightKg);
        if (!Number.isFinite(w) || w <= 0 || w > 1000) {
          throw new Error(`Informe uma carga válida (kg) para "${exerciseName}".`);
        }
        return {
          ...entry,
          exerciseName,
          weightKg: Math.round(w * 100) / 100,
          notes: entry.notes?.trim() || null,
          sortOrder: idx,
        };
      }
      return {
        ...entry,
        exerciseName,
        weightKg: null,
        notes: entry.notes?.trim() || null,
        sortOrder: idx,
      };
    });

    return {
      sessionDate: input.sessionDate,
      title,
      notes: input.notes?.trim() || null,
      entries: normalizedEntries,
    };
  }

  async createWorkoutSession(
    userId: string,
    input: CreateWorkoutSessionInput,
  ): Promise<WorkoutSessionWithEntries> {
    const normalized = this.normalizeWorkoutSessionInput(input);
    return this.provider.workout.createSession(userId, normalized);
  }

  async updateWorkoutSession(
    userId: string,
    sessionId: string,
    input: UpdateWorkoutSessionInput,
  ): Promise<WorkoutSessionWithEntries> {
    const normalized = this.normalizeWorkoutSessionInput(input);
    return this.provider.workout.updateSession(userId, sessionId, normalized);
  }

  async deleteWorkoutSession(userId: string, sessionId: string): Promise<void> {
    return this.provider.workout.deleteSession(userId, sessionId);
  }

  async upsertExercisePR(
    userId: string,
    input: UpsertExercisePRInput,
  ): Promise<ExercisePersonalRecord> {
    const exerciseName = input.exerciseName.trim();
    if (exerciseName.length < 2 || exerciseName.length > 80) {
      throw new Error('O nome do exercício deve ter entre 2 e 80 caracteres.');
    }
    const prValue = Number(input.prValue);
    if (!Number.isFinite(prValue) || prValue <= 0 || prValue > 1000) {
      throw new Error(
        input.mode === 'weight'
          ? 'Informe uma carga de PR válida (0.5–1000 kg).'
          : 'Informe um número de repetições válido (1–1000).',
      );
    }
    let prReps: number | null = null;
    if (input.mode === 'weight' && input.prReps !== null && input.prReps !== undefined) {
      const r = Number(input.prReps);
      if (!Number.isInteger(r) || r < 1 || r > 1000) {
        throw new Error('Repetições do PR inválidas (1–1000).');
      }
      prReps = r;
    }

    return this.provider.workout.upsertExercisePR(userId, {
      exerciseName,
      mode: input.mode,
      prValue: Math.round(prValue * 100) / 100,
      prReps,
      achievedDate: input.achievedDate ?? null,
      notes: input.notes?.trim() || null,
    });
  }

  async deleteExercisePR(
    userId: string,
    exerciseKey: string,
    mode: ExerciseMode,
  ): Promise<void> {
    return this.provider.workout.deleteExercisePR(userId, exerciseKey, mode);
  }

  // ---------------------------------------------------------------------------
  // Corrida (100% DESVINCULADO de Metas, XP e Disciplina!)
  // ---------------------------------------------------------------------------
  async createRunLog(
    userId: string,
    input: {
      runDate: DateKey;
      distanceKm: number;
      durationMinutes: number;
      minTargetKmSnapshot: number;
      notes?: string | null;
    },
  ): Promise<RunLog> {
    if (!Number.isFinite(input.distanceKm) || input.distanceKm <= 0 || input.distanceKm > 300) {
      throw new Error('Informe uma distância válida em km (0.1–300).');
    }
    if (
      !Number.isFinite(input.durationMinutes) ||
      input.durationMinutes <= 0 ||
      input.durationMinutes > 1440
    ) {
      throw new Error('Informe uma duração válida em minutos (1–1440).');
    }
    // Validate pace computation
    calculatePaceSecPerKm(input.distanceKm, input.durationMinutes);

    return this.provider.run.createRun(userId, {
      runDate: input.runDate,
      distanceKm: Math.round(input.distanceKm * 100) / 100,
      durationMinutes: Math.round(input.durationMinutes * 100) / 100,
      minTargetKmSnapshot: Math.max(0.1, Math.round(input.minTargetKmSnapshot * 100) / 100),
      notes: input.notes?.trim() || null,
    });
  }

  async deleteRunLog(userId: string, runId: string): Promise<void> {
    return this.provider.run.deleteRun(userId, runId);
  }
}
