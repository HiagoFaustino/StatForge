import { useMemo, useState } from 'react';
import { ChevronRight, History, Plus } from 'lucide-react';
import {
  calculateTacticalRank,
  evaluateWeeklyBalance,
  getAttributeRiskState,
  pickNextActionGoal,
} from '../../core';
import { useStatForge } from '../context/StatForgeContext';
import { AttributeCard } from '../components/AttributeCard';
import { DisciplineHeroCard } from '../components/DisciplineHeroCard';
import { GoalItem } from '../components/GoalItem';
import { NextActionCard } from '../components/NextActionCard';
import { EmptyState, ErrorBanner, LoadingSkeleton } from '../components/StateBlocks';
import { YesterdayBriefingBanner } from '../components/YesterdayBriefingBanner';
import { formatDateFullPtBr, formatDateShortPtBr } from '../utils/date';
import { getAttributeTheme } from '../utils/attributes';

export function HudPage({ onRequestNewGoal }: { onRequestNewGoal: () => void }) {
  const {
    dataLoading,
    dataError,
    refreshAll,
    effectiveDate,
    isDateSimulated,
    primaryAttributes,
    disciplineAttribute,
    disciplineState,
    attributes,
    todayGoals,
    completionsToday,
    weekCompletions,
    evaluations,
    xpEvents,
    highlightedAttrId,
    strengthRecentStat,
    energyRecentStat,
    setActiveTab,
    toggleGoal,
    briefingEvaluations,
    dismissBriefing,
  } = useStatForge();

  const [busyGoalId, setBusyGoalId] = useState<string | null>(null);

  const completedIds = useMemo(
    () => new Set(completionsToday.map((c) => c.goalId)),
    [completionsToday],
  );

  const rankInfo = useMemo(() => calculateTacticalRank(attributes), [attributes]);

  const weeklyBalance = useMemo(
    () =>
      disciplineState
        ? evaluateWeeklyBalance({
            dateKey: effectiveDate,
            primaryAttributes,
            completions: weekCompletions,
            lastWeeklyBalanceAwardWeek: disciplineState.lastWeeklyBalanceAwardWeek,
          })
        : undefined,
    [disciplineState, effectiveDate, primaryAttributes, weekCompletions],
  );

  const nextAction = useMemo(
    () =>
      pickNextActionGoal({
        primaryAttributes,
        todayGoals,
        completedGoalIds: completedIds,
      }),
    [primaryAttributes, todayGoals, completedIds],
  );

  if (dataLoading && attributes.length === 0) {
    return <LoadingSkeleton />;
  }

  if (dataError && attributes.length === 0) {
    return <ErrorBanner message={dataError} onRetry={() => void refreshAll()} />;
  }

  const todayScheduledCompletedCount = todayGoals.filter((g) => completedIds.has(g.id)).length;
  const xpEarnedToday = completionsToday.reduce((sum, c) => sum + c.awardedXp, 0);
  const attrMap = new Map(attributes.map((a) => [a.id, a]));
  const recentEvents = xpEvents.slice(0, 5);
  const lastEval = evaluations[0] ?? null;
  const allDoneToday = todayGoals.length > 0 && todayScheduledCompletedCount === todayGoals.length;

  const handleToggle = async (goalId: string) => {
    setBusyGoalId(goalId);
    try {
      await toggleGoal(goalId);
    } finally {
      setBusyGoalId(null);
    }
  };

  // On mobile preview, prioritize pending goals first (max 3), avoiding redundancy
  const previewGoals = [...todayGoals]
    .sort((a, b) => {
      const aDone = completedIds.has(a.id) ? 1 : 0;
      const bDone = completedIds.has(b.id) ? 1 : 0;
      return aDone - bDone;
    })
    .slice(0, 5);

  return (
    <div className="space-y-3.5 lg:space-y-5">
      {/* Compact single-line mobile header, full heading on desktop */}
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-mono text-xs tabular-nums text-sf-text-secondary lg:hidden">
            {formatDateShortPtBr(effectiveDate)} · {todayScheduledCompletedCount}/{todayGoals.length}{' '}
            feitas · +{xpEarnedToday} XP
            {isDateSimulated ? ' · Demo' : ''}
          </p>
          <div className="hidden lg:block">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-sf-inteligencia">
              Painel HUD {isDateSimulated ? '• Sandbox Demo' : ''}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-sf-text">
              {formatDateFullPtBr(effectiveDate)}
            </h1>
            <p className="mt-0.5 text-sm tabular-nums text-sf-text-secondary">
              {todayGoals.length > 0
                ? `${todayScheduledCompletedCount} de ${todayGoals.length} metas cumpridas hoje • +${xpEarnedToday} XP`
                : 'Descanso neutro hoje — nenhuma meta agendada'}
            </p>
          </div>
        </div>

        <button
          type="button"
          data-testid="hud-new-goal-btn"
          onClick={onRequestNewGoal}
          className="hidden min-h-[44px] items-center gap-1.5 rounded-[12px] bg-sf-inteligencia px-4 text-sm font-bold text-sf-void transition-opacity hover:opacity-90 lg:inline-flex"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
          <span>Nova meta</span>
        </button>
      </header>

      <YesterdayBriefingBanner
        evaluations={briefingEvaluations}
        onDismiss={dismissBriefing}
      />

      {disciplineAttribute && disciplineState && (
        <DisciplineHeroCard
          attribute={disciplineAttribute}
          state={disciplineState}
          scheduledCount={todayGoals.length}
          completedCount={todayScheduledCompletedCount}
          lastEvaluation={lastEval}
          rankInfo={rankInfo}
          weeklyBalance={weeklyBalance}
          onOpenDisciplineTab={() => setActiveTab('discipline')}
        />
      )}

      <NextActionCard
        recommendation={nextAction}
        bonusPercent={disciplineState?.bonusPercent ?? 0}
        allDoneToday={allDoneToday}
        busy={busyGoalId === nextAction?.goal.id}
        onComplete={(goalId) => void handleToggle(goalId)}
      />

      {/* 3 Primary Attributes — compact stack on mobile, 3-col grid on desktop */}
      <section aria-label="Atributos principais">
        <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-3 lg:gap-4">
          {primaryAttributes.map((attr) => {
            const riskState = getAttributeRiskState({
              attribute: attr,
              todayGoals,
              completedGoalIds: completedIds,
            });
            const isStrength = attr.slug === 'forca';
            const isEnergy = attr.slug === 'energia';
            return (
              <AttributeCard
                key={attr.id}
                attribute={attr}
                riskState={riskState}
                recentStat={isStrength ? strengthRecentStat : isEnergy ? energyRecentStat : null}
                recentStatLabel={isStrength ? 'Academia' : isEnergy ? 'Corrida' : undefined}
                onOpenRecentStat={
                  isStrength
                    ? () => setActiveTab('workout')
                    : isEnergy
                      ? () => setActiveTab('run')
                      : undefined
                }
                highlighted={highlightedAttrId === attr.id}
              />
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
        <section className="space-y-2.5 lg:col-span-7" aria-label="Metas de hoje">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold tabular-nums text-sf-text lg:text-base">
              Metas de hoje ({todayScheduledCompletedCount}/{todayGoals.length})
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('goals')}
              className="inline-flex min-h-[40px] items-center gap-0.5 rounded-[10px] px-2 text-xs font-semibold text-sf-inteligencia hover:bg-sf-inteligencia/10"
            >
              <span>Ver todas</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {todayGoals.length === 0 ? (
            <EmptyState
              title="Dia de descanso neutro"
              description="Nenhuma meta agendada para hoje. Sua streak e seus atributos estão protegidos!"
              actionLabel="Criar primeira meta"
              onAction={onRequestNewGoal}
            />
          ) : (
            <div className="space-y-2">
              {previewGoals.map((goal, idx) => (
                <div key={goal.id} className={idx >= 3 ? 'hidden lg:block' : undefined}>
                  <GoalItem
                    goal={goal}
                    attribute={attrMap.get(goal.attributeId)}
                    completion={completionsToday.find((c) => c.goalId === goal.id)}
                    bonusPercent={disciplineState?.bonusPercent ?? 0}
                    isScheduledToday
                    busy={busyGoalId === goal.id}
                    onToggle={handleToggle}
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Compact link on mobile; full panel on desktop */}
        <section className="lg:col-span-5" aria-label="Atividade recente">
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className="flex min-h-[44px] w-full items-center justify-between rounded-[12px] border border-sf-border/80 bg-sf-surface px-3.5 text-xs font-semibold text-sf-text-secondary hover:text-sf-text lg:hidden"
          >
            <span className="inline-flex items-center gap-2">
              <History className="h-4 w-4 text-sf-inteligencia" aria-hidden="true" />
              <span>Ver histórico recente ({xpEvents.length})</span>
            </span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="hidden space-y-3 lg:block">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-sf-text">Atividade recente</h2>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-[10px] px-2.5 text-xs font-semibold text-sf-text-secondary hover:bg-sf-elevated hover:text-sf-text"
              >
                <span>Histórico</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-[16px] border border-sf-border bg-sf-surface p-3.5">
              {recentEvents.length === 0 ? (
                <p className="py-4 text-center text-xs text-sf-text-secondary">
                  Conclua sua primeira meta para registrar XP aqui.
                </p>
              ) : (
                <ul className="divide-y divide-sf-border">
                  {recentEvents.map((ev) => {
                    const attr = attrMap.get(ev.attributeId);
                    const theme = getAttributeTheme(attr ?? 'inteligencia');
                    const positive = ev.deltaXp >= 0;
                    return (
                      <li key={ev.id} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: theme.color }}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-sf-text">
                              {ev.note ?? attr?.name ?? 'Evento de XP'}
                            </p>
                            <p className="font-mono text-[10px] text-sf-text-muted">
                              {formatDateShortPtBr(ev.eventDate)}
                              {ev.bonusPercent > 0 ? ` • +${ev.bonusPercent}% bônus` : ''}
                            </p>
                          </div>
                        </div>
                        <span
                          className="shrink-0 font-mono text-xs font-bold tabular-nums"
                          style={{ color: positive ? theme.textColor : '#FF4D5A' }}
                        >
                          {positive ? `+${ev.deltaXp}` : ev.deltaXp} XP
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
