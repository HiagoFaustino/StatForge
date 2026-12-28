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
  const theme = getAttributeTheme(attribute.slug);
  const Icon = theme.icon;
  const progress = calculateLevelProgress(attribute.totalXp);
  const remaining = progress.xpRequiredForNextLevel - progress.xpInCurrentLevel;

  return (
    <article
      data-testid={`attribute-card-${attribute.slug}`}
      className="relative flex flex-col overflow-hidden rounded-[16px] border bg-sf-surface p-4 shadow-sf-card transition-colors duration-150"
      style={{
        borderColor: highlighted ? theme.color : 'var(--sf-border-subtle)',
        boxShadow: highlighted ? `${theme.glow}, 0 8px 24px rgba(0,0,0,0.32)` : undefined,
      }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[2px]"
        style={{ backgroundColor: theme.color }}
      />

      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
            style={{ backgroundColor: theme.softBg, color: theme.color }}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="truncate font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-sf-text-secondary">
            {attribute.name}
          </span>
        </div>

        <span
          data-testid={`attribute-level-${attribute.slug}`}
          className="shrink-0 rounded-[8px] border px-2 py-1 font-mono text-xs font-bold tabular-nums"
          style={{
            borderColor: theme.borderColor,
            backgroundColor: theme.softBg,
            color: theme.textColor,
          }}
        >
          NV {String(progress.level).padStart(2, '0')}
        </span>
      </div>

      {/* XP Progress Bar */}
      <div className="mt-4">
        <div
          role="progressbar"
          aria-label={`Progresso de XP de ${attribute.name}`}
          aria-valuenow={progress.xpInCurrentLevel}
          aria-valuemin={0}
          aria-valuemax={progress.xpRequiredForNextLevel}
          className="h-2 w-full overflow-hidden rounded-full bg-sf-void"
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${progress.progressPercent}%`,
              backgroundColor: theme.color,
              boxShadow: progress.progressPercent > 0 ? theme.shadowBar : undefined,
            }}
          />
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 font-mono text-xs tabular-nums">
          <span data-testid={`attribute-xp-${attribute.slug}`} className="text-sf-text">
            {progress.xpInCurrentLevel} / {progress.xpRequiredForNextLevel} XP
          </span>
          {!compact ? (
            <span className="text-sf-text-secondary">Faltam {remaining}</span>
          ) : (
            <span className="text-sf-text-secondary">Total {progress.totalXp}</span>
          )}
        </div>
      </div>

      {/* Daily Risk Micro-state */}
      {riskState && (
        <div
          data-testid={`attribute-risk-${attribute.slug}`}
          className="mt-3 space-y-1 text-xs"
        >
          {riskState.status === 'protected' && (
            <p className="inline-flex items-center gap-1.5 rounded-full border border-sf-energia/40 bg-sf-energia/12 px-2 py-0.5 font-semibold text-sf-energia">
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">
                {riskState.completedCount >= riskState.scheduledCount
                  ? `Tudo feito (${riskState.completedCount}/${riskState.scheduledCount})`
                  : `Queda evitada (${riskState.completedCount}/${riskState.scheduledCount})`}
              </span>
            </p>
          )}

          {riskState.status === 'at_risk' && (
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sf-disciplina-gold/45 bg-sf-disciplina-gold/12 px-2 py-0.5 font-semibold text-sf-disciplina-gold">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Em risco</span>
              </span>
              <p className="font-mono text-[11px] tabular-nums text-sf-text-secondary">
                0/{riskState.scheduledCount} hoje · faça 1 p/ evitar -{riskState.potentialPenaltyXp} XP
              </p>
              {riskState.willDemoteIfFailed && (
                <p
                  data-testid={`attribute-demotion-warning-${attribute.slug}`}
                  className="font-mono text-[11px] font-semibold tabular-nums text-sf-forca"
                >
                  ⚠ Risco de cair p/ NV {String(riskState.levelIfFailed).padStart(2, '0')} (piso 0 XP)
                </p>
              )}
            </div>
          )}

          {riskState.status === 'neutral' && (
            <p className="inline-flex items-center gap-1 text-[11px] text-sf-text-muted">
              <Minus className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Sem metas hoje</span>
            </p>
          )}
        </div>
      )}

      {/* Independent recentStat footer (Força -> Academia, Energia -> Corrida) */}
      {recentStat && (
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-sf-border pt-2.5 text-[11px]">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="rounded bg-sf-elevated px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.06em] text-sf-inteligencia">
              Livre
            </span>
            <span className="truncate font-mono tabular-nums text-sf-text-secondary">
              {recentStatLabel ? `${recentStatLabel}: ` : ''}
              {recentStat}
            </span>
          </div>
          {onOpenRecentStat && (
            <button
              type="button"
              onClick={onOpenRecentStat}
              className="inline-flex min-h-[32px] shrink-0 items-center gap-0.5 rounded px-1.5 font-semibold text-sf-inteligencia hover:bg-sf-inteligencia/10"
              aria-label={`Ver ${recentStatLabel ?? 'diário livre'}`}
            >
              <span>Ver</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </article>
  );
}
