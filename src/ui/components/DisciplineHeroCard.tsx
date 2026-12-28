import {
  ChevronRight,
  Flame,
  Scale,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Trophy,
} from 'lucide-react';
import {
  calculateLevelProgress,
  DISCIPLINE_SHIELD_MAX,
  getDaysUntilNextShield,
  getNextBonusTierInfo,
  WEEKLY_BALANCE_BONUS_XP,
  type Attribute,
  type DailyEvaluation,
  type DisciplineState,
  type TacticalRankInfo,
  type WeeklyBalanceStatus,
} from '../../core';

interface DisciplineHeroCardProps {
  attribute: Attribute;
  state: DisciplineState;
  scheduledCount: number;
  completedCount: number;
  lastEvaluation?: DailyEvaluation | null;
  rankInfo?: TacticalRankInfo;
  weeklyBalance?: WeeklyBalanceStatus;
  onOpenDisciplineTab?: () => void;
  expanded?: boolean;
}

export function DisciplineHeroCard({
  attribute,
  state,
  scheduledCount,
  completedCount,
  lastEvaluation,
  rankInfo,
  weeklyBalance,
  onOpenDisciplineTab,
  expanded = false,
}: DisciplineHeroCardProps) {
  const progress = calculateLevelProgress(attribute.totalXp);
  const tier = getNextBonusTierInfo(state.currentStreak);
  const daysToShield = getDaysUntilNextShield(state.currentStreak, state.streakShields);

  let statusKind: 'completed' | 'in_progress' | 'rest' | 'failed';
  let statusLabel: string;
  let statusColor: string;
  let statusClasses: string;
  let StatusIcon = ShieldCheck;

  if (scheduledCount === 0) {
    statusKind = 'rest';
    statusLabel = 'Descanso neutro';
    statusColor = '#CBD5E1';
    statusClasses = 'border-slate-500/40 bg-slate-500/15 text-slate-200';
    StatusIcon = Sun;
  } else if (completedCount === scheduledCount) {
    statusKind = 'completed';
    statusLabel = `Cumprido ${completedCount}/${scheduledCount}`;
    statusColor = '#22C55E';
    statusClasses = 'border-sf-energia/45 bg-sf-energia/15 text-sf-energia';
    StatusIcon = ShieldCheck;
  } else if (
    lastEvaluation?.status === 'failed' &&
    state.currentStreak === 0 &&
    completedCount === 0
  ) {
    statusKind = 'failed';
    statusLabel = `Em queda · ${completedCount}/${scheduledCount}`;
    statusColor = '#FF4D5A';
    statusClasses = 'border-sf-forca/50 bg-sf-forca/15 text-sf-forca';
    StatusIcon = ShieldAlert;
  } else {
    const missing = scheduledCount - completedCount;
    statusKind = 'in_progress';
    statusLabel = `${completedCount}/${scheduledCount} · faltam ${missing}`;
    statusColor = '#FACC15';
    statusClasses = 'border-sf-disciplina-gold/45 bg-sf-disciplina-gold/15 text-sf-disciplina-gold';
    StatusIcon = Flame;
  }

  // Compact HUD mode (clean, zero nested boxes on mobile)
  if (!expanded) {
    return (
      <section
        data-testid="discipline-hero-card"
        data-status={statusKind}
        className="sf-discipline-card relative overflow-hidden rounded-[16px] p-3.5 sm:p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-sf-disciplina-gold/20 to-sf-disciplina-violet/25 text-sf-disciplina-gold">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-base font-bold leading-tight text-sf-text">
                  Disciplina
                </h2>
                <span
                  data-testid="discipline-level"
                  className="shrink-0 font-mono text-xs font-bold tabular-nums text-sf-disciplina-gold"
                >
                  NV {String(progress.level).padStart(2, '0')}
                </span>
              </div>
              {rankInfo && (
                <p
                  data-testid="tactical-rank-badge"
                  className="truncate font-mono text-[10px] font-semibold text-sf-disciplina-violet-text"
                >
                  {rankInfo.label} · Nv.{rankInfo.totalLevel}
                </p>
              )}
            </div>
          </div>

          <span
            data-testid="discipline-status-badge"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold tabular-nums"
            style={{ color: statusColor }}
          >
            <StatusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{statusLabel}</span>
          </span>
        </div>

        {/* XP Bar */}
        <div className="mt-3">
          <div
            role="progressbar"
            aria-label="Progresso de XP de Disciplina"
            aria-valuenow={progress.xpInCurrentLevel}
            aria-valuemin={0}
            aria-valuemax={progress.xpRequiredForNextLevel}
            className="h-2 w-full overflow-hidden rounded-full bg-sf-void"
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${progress.progressPercent}%`,
                background: 'linear-gradient(90deg, #FACC15 0%, #A855F7 100%)',
                boxShadow:
                  progress.progressPercent > 0 ? '0 0 10px rgba(250, 204, 21, 0.4)' : undefined,
              }}
            />
          </div>
          <div className="mt-1 flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
            <span data-testid="discipline-xp" className="text-sf-text-secondary">
              {progress.xpInCurrentLevel} / {progress.xpRequiredForNextLevel} XP
            </span>
            <span
              data-testid="discipline-best-streak"
              className="text-sf-text-muted"
            >
              Rec {state.bestStreak}d
            </span>
          </div>
        </div>

        {/* Single clean metric strip — NO nested borders */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-sf-border/70 pt-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums">
            <span
              data-testid="discipline-streak"
              className="inline-flex items-center gap-1 font-bold text-sf-text"
            >
              <Flame className="h-3.5 w-3.5 text-sf-disciplina-gold" aria-hidden="true" />
              {state.currentStreak}d
            </span>
            <span
              data-testid="discipline-bonus"
              className="inline-flex items-center gap-1 font-bold text-sf-disciplina-gold"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />+{state.bonusPercent}% XP
            </span>
            <span
              data-testid="discipline-shields"
              className="inline-flex items-center gap-1 font-semibold text-[#38BDF8]"
            >
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              {state.streakShields}/{DISCIPLINE_SHIELD_MAX}
            </span>
          </div>

          {onOpenDisciplineTab && (
            <button
              type="button"
              onClick={onOpenDisciplineTab}
              className="inline-flex min-h-[36px] items-center gap-0.5 rounded-[8px] px-1.5 text-xs font-semibold text-sf-disciplina-gold hover:bg-sf-disciplina-gold/10"
            >
              <span>Detalhes</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {weeklyBalance && (
          <p
            data-testid="weekly-balance-status"
            className="mt-1.5 font-mono text-[10px] tabular-nums text-sf-text-muted"
          >
            Equilíbrio semanal: {weeklyBalance.activePrimaryCount}/{weeklyBalance.totalPrimaryCount}
            {weeklyBalance.alreadyAwarded
              ? ` · ✓ +${WEEKLY_BALANCE_BONUS_XP} XP recebido`
              : ` · +${WEEKLY_BALANCE_BONUS_XP} XP`}
          </p>
        )}
      </section>
    );
  }

  // Expanded mode (dedicated Discipline tab)
  return (
    <section
      data-testid="discipline-hero-card"
      data-status={statusKind}
      className="sf-discipline-card relative overflow-hidden rounded-[16px] p-4 sm:p-5"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 h-3 w-3 border-l-2 border-t-2 border-sf-disciplina-gold/70"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 h-3 w-3 border-r-2 border-t-2 border-sf-disciplina-violet/80"
      />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-sf-disciplina-gold/40 bg-gradient-to-br from-sf-disciplina-gold/20 to-sf-disciplina-violet/25 text-sf-disciplina-gold">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-sf-disciplina-violet-text">
              Núcleo de Streak, Escudo & Bônus
            </span>
            <h2 className="truncate text-lg font-bold tracking-tight text-sf-text">Disciplina</h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {rankInfo && (
            <span
              data-testid="tactical-rank-badge"
              className="inline-flex items-center gap-1 rounded-[8px] border border-sf-disciplina-violet/45 bg-sf-disciplina-violet/15 px-2 py-1 font-mono text-[11px] font-bold tabular-nums text-sf-disciplina-violet-text"
            >
              <Trophy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {rankInfo.label} · Nv.{rankInfo.totalLevel}
            </span>
          )}
          <span
            data-testid="discipline-level"
            className="rounded-[8px] border border-sf-disciplina-gold/45 bg-sf-disciplina-gold/12 px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-sf-disciplina-gold"
          >
            NV {String(progress.level).padStart(2, '0')}
          </span>
          <span
            data-testid="discipline-status-badge"
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums ${statusClasses}`}
          >
            <StatusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{statusLabel}</span>
          </span>
        </div>
      </div>

      <div className="mt-4">
        <div
          role="progressbar"
          aria-label="Progresso de XP de Disciplina"
          aria-valuenow={progress.xpInCurrentLevel}
          aria-valuemin={0}
          aria-valuemax={progress.xpRequiredForNextLevel}
          className="h-2.5 w-full overflow-hidden rounded-full bg-sf-void"
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${progress.progressPercent}%`,
              background: 'linear-gradient(90deg, #FACC15 0%, #A855F7 100%)',
              boxShadow:
                progress.progressPercent > 0 ? '0 0 12px rgba(250, 204, 21, 0.45)' : undefined,
            }}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-2 font-mono text-xs tabular-nums">
          <span data-testid="discipline-xp" className="text-sf-text">
            {progress.xpInCurrentLevel} / {progress.xpRequiredForNextLevel} XP
          </span>
          <span className="text-sf-text-secondary">Total: {progress.totalXp} XP</span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-[12px] border border-sf-border bg-sf-void/60 px-3 py-2.5">
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-sf-text-secondary">
            Streak Atual
          </p>
          <p
            data-testid="discipline-streak"
            className="mt-0.5 flex items-center gap-1.5 font-mono text-xl font-bold tabular-nums text-sf-text"
          >
            <Flame className="h-4 w-4 text-sf-disciplina-gold" aria-hidden="true" />
            <span>{state.currentStreak}</span>
            <span className="text-xs font-medium text-sf-text-secondary">
              {state.currentStreak === 1 ? 'dia' : 'dias'}
            </span>
          </p>
        </div>

        <div className="rounded-[12px] border border-sf-border bg-sf-void/60 px-3 py-2.5">
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-sf-text-secondary">
            Recorde
          </p>
          <p
            data-testid="discipline-best-streak"
            className="mt-0.5 font-mono text-xl font-bold tabular-nums text-sf-text"
          >
            {state.bestStreak}{' '}
            <span className="text-xs font-medium text-sf-text-secondary">
              {state.bestStreak === 1 ? 'dia' : 'dias'}
            </span>
          </p>
        </div>

        <div
          title="A cada 14 dias seguidos você ganha 1 escudo (máx. 2) que protege streak, Disciplina e atributos (-30%) em 1 dia de falha."
          className="rounded-[12px] border border-[#38BDF8]/35 bg-[#38BDF8]/10 px-3 py-2.5"
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#38BDF8]">
            Escudos
          </p>
          <p
            data-testid="discipline-shields"
            className="mt-0.5 flex items-center gap-1.5 font-mono text-lg font-bold tabular-nums text-sf-text"
          >
            <Shield className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
            <span>
              {state.streakShields}/{DISCIPLINE_SHIELD_MAX}
            </span>
          </p>
          <p className="text-[10px] text-sf-text-secondary">
            {daysToShield !== null ? `próx. em ${daysToShield}d` : 'máximo'}
          </p>
        </div>

        <div className="flex flex-col justify-center gap-1 rounded-[12px] border border-sf-disciplina-violet/35 bg-sf-disciplina-violet/10 px-3 py-2.5">
          <span
            data-testid="discipline-bonus"
            className="inline-flex w-fit items-center gap-1 rounded-full bg-sf-disciplina-gold px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums text-sf-void"
          >
            <Sparkles className="h-3 w-3" aria-hidden="true" />+{state.bonusPercent}% XP
          </span>
          <span className="text-[10px] font-medium text-sf-disciplina-violet-text">
            {tier.nextBonusPercent !== null
              ? `Próx.: +${tier.nextBonusPercent}% (${tier.daysUntilNextTier}d)`
              : 'Bônus máximo (+50%)'}
          </span>
        </div>
      </div>

      {weeklyBalance && (
        <div
          data-testid="weekly-balance-status"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-sf-border bg-sf-void/50 px-3 py-2 text-xs"
        >
          <span className="inline-flex items-center gap-1.5 text-sf-text-secondary">
            <Scale className="h-3.5 w-3.5 text-sf-inteligencia" aria-hidden="true" />
            <span>
              Equilíbrio semanal:{' '}
              <strong className="font-mono tabular-nums text-sf-text">
                {weeklyBalance.activePrimaryCount}/{weeklyBalance.totalPrimaryCount}
              </strong>{' '}
              atributos ativos
            </span>
          </span>
          <span
            className={`font-mono text-[11px] font-semibold ${
              weeklyBalance.alreadyAwarded ? 'text-sf-energia' : 'text-sf-disciplina-gold'
            }`}
          >
            {weeklyBalance.alreadyAwarded
              ? `✓ +${WEEKLY_BALANCE_BONUS_XP} XP recebido`
              : `Bônus: +${WEEKLY_BALANCE_BONUS_XP} XP na Disciplina`}
          </span>
        </div>
      )}
    </section>
  );
}
