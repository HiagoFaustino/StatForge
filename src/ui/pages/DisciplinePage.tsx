import { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Clock,
  Loader2,
  RotateCcw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import {
  calculateDisciplineBonusPercent,
  calculateTacticalRank,
  DISCIPLINE_BONUS_MAX_PERCENT,
  DISCIPLINE_PENALTY_XP,
  DISCIPLINE_SUCCESS_XP,
  evaluateWeeklyBalance,
  getNextBonusTierInfo,
} from '../../core';
import { useStatForge } from '../context/StatForgeContext';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { DisciplineHeroCard } from '../components/DisciplineHeroCard';
import { GoalItem } from '../components/GoalItem';
import { Heatmap35Days } from '../components/Heatmap35Days';
import { formatDateFullPtBr, getTimeUntilDayCutoff } from '../utils/date';

const BONUS_MILESTONES = [0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30] as const;

export function DisciplinePage() {
  const {
    attributes,
    primaryAttributes,
    disciplineAttribute,
    disciplineState,
    todayGoals,
    completionsToday,
    weekCompletions,
    evaluations,
    effectiveDate,
    realToday,
    dayCutoffHour,
    simulatorAllowed,
    isDateSimulated,
    toggleGoal,
    closeCurrentDayAndAdvance,
    resetSimulatedDate,
    resetDemoAccount,
    disciplineFeedback,
    dismissDisciplineFeedback,
  } = useStatForge();

  const [busyGoalId, setBusyGoalId] = useState<string | null>(null);
  const [closingDay, setClosingDay] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [confirmResetDemo, setConfirmResetDemo] = useState(false);
  const [countdown, setCountdown] = useState(() =>
    getTimeUntilDayCutoff(new Date(), dayCutoffHour),
  );

  useEffect(() => {
    setCountdown(getTimeUntilDayCutoff(new Date(), dayCutoffHour));
    const id = window.setInterval(() => {
      setCountdown(getTimeUntilDayCutoff(new Date(), dayCutoffHour));
    }, 30000);
    return () => window.clearInterval(id);
  }, [dayCutoffHour]);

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

  if (!disciplineAttribute || !disciplineState) {
    return null;
  }

  const attrMap = new Map(attributes.map((a) => [a.id, a]));
  const completedIds = new Set(completionsToday.map((c) => c.goalId));
  const completedCount = todayGoals.filter((g) => completedIds.has(g.id)).length;
  const scheduledCount = todayGoals.length;
  const hasPendingToday = scheduledCount > 0 && completedCount < scheduledCount;
  const tier = getNextBonusTierInfo(disciplineState.currentStreak);
  const progressToMaxPercent = Math.min(
    100,
    Math.floor((disciplineState.bonusPercent / DISCIPLINE_BONUS_MAX_PERCENT) * 100),
  );

  let previewLabel: string;
  let previewColor: string;
  if (scheduledCount === 0) {
    previewLabel = `Descanso neutro: streak mantido em ${disciplineState.currentStreak}d (0 XP)`;
    previewColor = 'text-slate-200';
  } else if (completedCount === scheduledCount) {
    const nextStreak = disciplineState.currentStreak + 1;
    const nextBonus = calculateDisciplineBonusPercent(nextStreak);
    previewLabel = `Dia cumprido previsto: streak → ${nextStreak}d, bônus → +${nextBonus}%, +${DISCIPLINE_SUCCESS_XP} XP Disciplina`;
    previewColor = 'text-sf-energia';
  } else if (disciplineState.streakShields > 0) {
    previewLabel = `Escudo ativo: ao falhar (${completedCount}/${scheduledCount}), consome 1 escudo protegendo streak, Disciplina e atributos (-30%).`;
    previewColor = 'text-[#38BDF8]';
  } else {
    previewLabel = `Falha prevista (${completedCount}/${scheduledCount}): streak zera, bônus → +0%, Disciplina -${DISCIPLINE_PENALTY_XP} XP e atributos com 0/N caem -30% (piso 0 XP).`;
    previewColor = 'text-sf-forca';
  }

  const handleToggle = async (goalId: string) => {
    setBusyGoalId(goalId);
    try {
      await toggleGoal(goalId);
    } finally {
      setBusyGoalId(null);
    }
  };

  const handleCloseDay = async () => {
    setClosingDay(true);
    try {
      await closeCurrentDayAndAdvance();
    } finally {
      setClosingDay(false);
    }
  };

  const handleResetDate = async () => {
    setResetting(true);
    try {
      await resetSimulatedDate();
    } finally {
      setResetting(false);
    }
  };

  const handleConfirmResetDemo = async () => {
    setResetting(true);
    try {
      await resetDemoAccount();
      setConfirmResetDemo(false);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-5">
      <header>
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-sf-disciplina-gold">
          Multiplicador, Escudo & Histórico
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-sf-text">Disciplina</h1>
        <p className="mt-0.5 text-sm text-sf-text-secondary">
          Cumpra todas as metas agendadas para ganhar +5% XP a cada 3 dias (até +50%) e 1 Escudo a
          cada 14 dias.
        </p>
      </header>

      {disciplineFeedback && (
        <div
          role="status"
          data-testid="discipline-feedback-banner"
          className={`flex items-start justify-between gap-3 rounded-[14px] border p-4 ${
            disciplineFeedback.evaluation.status === 'completed'
              ? 'border-sf-energia/50 bg-sf-energia/12'
              : disciplineFeedback.evaluation.status === 'shielded'
                ? 'border-[#38BDF8]/55 bg-[#38BDF8]/12'
                : disciplineFeedback.evaluation.status === 'rest'
                  ? 'border-slate-400/45 bg-slate-500/15'
                  : 'border-sf-forca/55 bg-sf-forca/12'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {disciplineFeedback.evaluation.status === 'completed' ? (
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-sf-energia" aria-hidden="true" />
            ) : disciplineFeedback.evaluation.status === 'shielded' ? (
              <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#38BDF8]" aria-hidden="true" />
            ) : disciplineFeedback.evaluation.status === 'rest' ? (
              <Sun className="mt-0.5 h-5 w-5 shrink-0 text-slate-200" aria-hidden="true" />
            ) : (
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-sf-forca" aria-hidden="true" />
            )}
            <div>
              <p className="text-sm font-bold text-sf-text">{disciplineFeedback.headline}</p>
              <p className="mt-0.5 text-xs text-sf-text-secondary">{disciplineFeedback.detail}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Fechar resumo da avaliação"
            onClick={dismissDisciplineFeedback}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] text-sf-text-secondary hover:text-sf-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <DisciplineHeroCard
        attribute={disciplineAttribute}
        state={disciplineState}
        scheduledCount={scheduledCount}
        completedCount={completedCount}
        lastEvaluation={evaluations[0] ?? null}
        rankInfo={rankInfo}
        weeklyBalance={weeklyBalance}
        expanded
      />

      {/* Progressive Bonus Scale */}
      <section className="rounded-[16px] border border-sf-border bg-sf-surface p-4 shadow-sf-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-sf-text">
            <Sparkles className="h-4 w-4 text-sf-disciplina-gold" aria-hidden="true" />
            Escala de Bônus Progressivo
          </h2>
          <span className="font-mono text-xs tabular-nums text-sf-disciplina-gold">
            +{disciplineState.bonusPercent}% / +{DISCIPLINE_BONUS_MAX_PERCENT}%
          </span>
        </div>

        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-sf-void">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${progressToMaxPercent}%`,
              background: 'linear-gradient(90deg, #FACC15 0%, #A855F7 100%)',
            }}
          />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="rounded-[10px] border border-sf-border bg-sf-void/60 p-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-sf-text-secondary">
              Faixa atual
            </p>
            <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-sf-disciplina-gold">
              +{tier.currentBonusPercent}% XP
            </p>
          </div>
          <div className="rounded-[10px] border border-sf-border bg-sf-void/60 p-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-sf-text-secondary">
              Próxima faixa
            </p>
            <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-sf-disciplina-violet-text">
              {tier.nextBonusPercent !== null
                ? `+${tier.nextBonusPercent}% (${tier.daysUntilNextTier}d)`
                : 'Máximo atingido'}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Marcos de streak">
          {BONUS_MILESTONES.map((days) => {
            const pct = calculateDisciplineBonusPercent(days);
            const reached = disciplineState.currentStreak >= days;
            return (
              <span
                key={days}
                className={`rounded-[6px] border px-2 py-1 font-mono text-[10px] font-semibold tabular-nums ${
                  reached
                    ? 'border-sf-disciplina-gold/50 bg-sf-disciplina-gold/15 text-sf-disciplina-gold'
                    : 'border-sf-border bg-sf-void text-sf-text-muted'
                }`}
              >
                {days}d: +{pct}%
              </span>
            );
          })}
        </div>
      </section>

      {/* Scheduled Goals Sustaining Today */}
      <section className="space-y-2.5">
        <h2 className="text-base font-bold tabular-nums text-sf-text">
          Metas que sustentam hoje ({completedCount}/{scheduledCount})
        </h2>

        {scheduledCount === 0 ? (
          <div
            data-testid="neutral-rest-card"
            className="flex items-start gap-3 rounded-[14px] border border-slate-500/40 bg-slate-500/10 p-4"
          >
            <Sun className="mt-0.5 h-5 w-5 shrink-0 text-slate-200" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-sf-text">Descanso Neutro</p>
              <p className="mt-0.5 text-xs leading-relaxed text-sf-text-secondary">
                Nenhuma meta está agendada para {formatDateFullPtBr(effectiveDate)}. Streak,
                Disciplina e atributos permanecem intactos.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {todayGoals.map((goal) => (
              <GoalItem
                key={goal.id}
                goal={goal}
                attribute={attrMap.get(goal.attributeId)}
                completion={completionsToday.find((c) => c.goalId === goal.id)}
                bonusPercent={disciplineState.bonusPercent}
                isScheduledToday
                busy={busyGoalId === goal.id}
                onToggle={handleToggle}
              />
            ))}
          </div>
        )}
      </section>

      {/* Heatmap 35 Days (5x7) */}
      <Heatmap35Days
        evaluations={evaluations}
        primaryAttributes={primaryAttributes}
        effectiveDate={effectiveDate}
        todayScheduledCount={scheduledCount}
        todayCompletedCount={completedCount}
      />

      {/* REAL CALENDAR vs SANDBOX DEMO */}
      {!simulatorAllowed ? (
        <section
          data-testid="real-calendar-panel"
          className="rounded-[16px] border border-sf-border bg-sf-surface p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-sf-inteligencia" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-bold text-sf-text">Calendário Real</h2>
                <p className="mt-0.5 text-xs text-sf-text-secondary">
                  Fechamento automático na virada do dia lógica ({String(dayCutoffHour).padStart(2, '0')}
                  :00). Sem avanço manual em contas reais.
                </p>
              </div>
            </div>
            <span
              data-testid="day-countdown-badge"
              className={`rounded-full border px-3 py-1 font-mono text-xs font-bold tabular-nums ${
                countdown.isUrgent && hasPendingToday
                  ? 'border-sf-disciplina-gold/55 bg-sf-disciplina-gold/15 text-sf-disciplina-gold'
                  : 'border-sf-border-strong bg-sf-void text-sf-text'
              }`}
            >
              Dia fecha em {countdown.label}
            </span>
          </div>
          <p className="mt-2.5 text-xs text-sf-text-muted">
            Data lógica ativa:{' '}
            <span className="font-mono font-semibold text-sf-text">
              {realToday} ({formatDateFullPtBr(realToday)})
            </span>
          </p>
        </section>
      ) : (
        <section
          data-testid="sandbox-demo-panel"
          className="rounded-[16px] border border-dashed border-sf-disciplina-gold/60 bg-sf-surface p-4 shadow-sf-card"
        >
          <div className="flex items-start gap-2.5">
            <CalendarClock
              className="mt-0.5 h-5 w-5 shrink-0 text-sf-disciplina-gold"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-sf-text">SANDBOX DEMO</h2>
                <span className="rounded-full bg-sf-disciplina-gold px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-sf-void">
                  Simulador de Tempo
                </span>
              </div>
              <p className="mt-1 text-xs text-sf-text-secondary">
                Exclusivo da Conta Demo / modo de teste. Contas reais seguem apenas o calendário
                automático.
              </p>
            </div>
          </div>

          <div className="mt-3 rounded-[12px] border border-sf-border bg-sf-void/70 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-sf-text-secondary">Data efetiva simulada</span>
              <span
                data-testid="effective-date-value"
                className="font-mono font-bold tabular-nums text-sf-text"
              >
                {effectiveDate} ({formatDateFullPtBr(effectiveDate)})
              </span>
            </div>
            <p className={`mt-2 text-xs font-medium ${previewColor}`}>{previewLabel}</p>
          </div>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              data-testid="close-day-btn"
              disabled={closingDay}
              onClick={handleCloseDay}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-[12px] bg-sf-disciplina-gold px-4 text-sm font-bold text-sf-void transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {closingDay && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{closingDay ? 'Avaliando...' : '+1 dia (Fechar e Avaliar)'}</span>
            </button>

            {isDateSimulated && (
              <button
                type="button"
                data-testid="reset-date-btn"
                disabled={resetting}
                onClick={handleResetDate}
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-[12px] border border-sf-border-strong bg-sf-elevated px-4 text-xs font-semibold text-sf-text hover:bg-sf-border disabled:opacity-60"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Restaurar data real</span>
              </button>
            )}

            <button
              type="button"
              data-testid="reset-demo-btn"
              disabled={resetting}
              onClick={() => setConfirmResetDemo(true)}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-[12px] border border-sf-forca/45 bg-sf-forca/10 px-4 text-xs font-semibold text-sf-forca hover:bg-sf-forca/20 disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Resetar Demo</span>
            </button>
          </div>
        </section>
      )}

      <ConfirmDeleteModal
        open={confirmResetDemo}
        title="Resetar Conta Demo?"
        description="Todos os dados simulados da Conta Demo (metas, avaliações futuras, treinos e corridas) voltarão ao seed inicial limpo."
        busy={resetting}
        onCancel={() => setConfirmResetDemo(false)}
        onConfirm={() => void handleConfirmResetDemo()}
      />
    </div>
  );
}
