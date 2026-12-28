import { AlertTriangle, Check, ChevronRight, Minus } from 'lucide-react';
import {
  calculateLevelProgress,
  type Attribute,
  type AttributeRiskState,
} from '../../core';
import { getAttributeTheme } from '../utils/attributes';

interface AttributeCardProps {
  attribute: Attribute;
  riskState?: AttributeRiskState;
  recentStat?: string | null;
  recentStatLabel?: string;
  onOpenRecentStat?: () => void;
  highlighted?: boolean;
  compact?: boolean;
}

export function AttributeCard({
  attribute,
  riskState,
  recentStat,
  recentStatLabel,
  onOpenRecentStat,
  highlighted = false,
  compact = false,
}: AttributeCardProps) {
  const theme = getAttributeTheme(attribute);
  const Icon = theme.icon;
  const progress = calculateLevelProgress(attribute.totalXp);
  const remaining = progress.xpRequiredForNextLevel - progress.xpInCurrentLevel;

  return (
    <article
      data-testid={`attribute-card-${attribute.slug}`}
      className="relative flex flex-col overflow-hidden rounded-[14px] border bg-sf-surface p-3.5 transition-colors duration-150 sm:rounded-[16px] sm:p-4 lg:shadow-sf-card"
      style={{
        borderColor: highlighted ? theme.color : 'rgba(36, 48, 68, 0.85)',
        boxShadow: highlighted ? theme.glow : undefined,
      }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[2px]"
        style={{ backgroundColor: theme.color }}
      />

      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px]"
            style={{ backgroundColor: theme.softBg, color: theme.color }}
          >
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <span className="truncate font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-sf-text">
            {attribute.name}
          </span>
        </div>

        <span
          data-testid={`attribute-level-${attribute.slug}`}
          className="shrink-0 font-mono text-xs font-bold tabular-nums"
          style={{ color: theme.textColor }}
        >
          NV {String(progress.level).padStart(2, '0')}
        </span>
      </div>

      {/* XP Progress Bar */}
      <div className="mt-2.5 sm:mt-3.5">
        <div
          role="progressbar"
          aria-label={`Progresso de XP de ${attribute.name}`}
          aria-valuenow={progress.xpInCurrentLevel}
          aria-valuemin={0}
          aria-valuemax={progress.xpRequiredForNextLevel}
          className="h-2 w-full overflow-hidden rounded-full bg-sf-void"
        >
          <div
            className={`relative h-full overflow-hidden rounded-full transition-all duration-300 ${
              highlighted ? 'sf-xp-sweep' : ''
            }`}
            style={{
              width: `${progress.progressPercent}%`,
              backgroundColor: theme.color,
              boxShadow: progress.progressPercent > 0 ? theme.shadowBar : undefined,
            }}
          />
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
          <span data-testid={`attribute-xp-${attribute.slug}`} className="text-sf-text">
            {progress.xpInCurrentLevel} / {progress.xpRequiredForNextLevel} XP
          </span>
          {!compact ? (
            <span className="text-sf-text-muted">Faltam {remaining}</span>
          ) : (
            <span className="text-sf-text-muted">Total {progress.totalXp}</span>
          )}
        </div>
      </div>

      {/* Clean inline daily status (no nested pill borders) */}
      {riskState && (
        <div
          data-testid={`attribute-risk-${attribute.slug}`}
          className="mt-2 space-y-0.5 text-[11px]"
        >
          {riskState.status === 'protected' && (
            <p className="inline-flex items-center gap-1 font-semibold text-sf-energia">
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">
                {riskState.completedCount >= riskState.scheduledCount
                  ? `Tudo feito (${riskState.completedCount}/${riskState.scheduledCount})`
                  : `Queda evitada (${riskState.completedCount}/${riskState.scheduledCount})`}
              </span>
            </p>
          )}

          {riskState.status === 'at_risk' && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono tabular-nums">
              <span className="inline-flex items-center gap-1 font-semibold text-sf-disciplina-gold">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  0/{riskState.scheduledCount} hoje · -{riskState.potentialPenaltyXp} XP
                </span>
              </span>
              {riskState.willDemoteIfFailed && (
                <span
                  data-testid={`attribute-demotion-warning-${attribute.slug}`}
                  className="font-semibold text-sf-forca"
                >
                  ⚠ cai p/ NV {String(riskState.levelIfFailed).padStart(2, '0')}
                </span>
              )}
            </div>
          )}

          {riskState.status === 'neutral' && (
            <p className="inline-flex items-center gap-1 text-sf-text-muted">
              <Minus className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Sem metas hoje</span>
            </p>
          )}
        </div>
      )}

      {/* Lightweight independent recentStat footer */}
      {recentStat && (
        <button
          type="button"
          onClick={onOpenRecentStat}
          className="mt-2 flex min-h-[38px] w-full items-center justify-between gap-2 border-t border-sf-border/70 pt-2 text-left text-[11px] text-sf-text-secondary transition-colors hover:text-sf-text"
          aria-label={`Ver ${recentStatLabel ?? 'diário livre'}`}
        >
          <span className="truncate font-mono tabular-nums">
            {recentStatLabel ? `${recentStatLabel} · ` : ''}
            {recentStat}
          </span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-sf-text-muted" aria-hidden="true" />
        </button>
      )}
    </article>
  );
}
