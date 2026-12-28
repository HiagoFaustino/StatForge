import { Check, Loader2, Target } from 'lucide-react';
import {
  applyDisciplineBonus,
  type NextActionRecommendation,
} from '../../core';
import { getAttributeTheme } from '../utils/attributes';

interface NextActionCardProps {
  recommendation: NextActionRecommendation | null;
  bonusPercent: number;
  allDoneToday: boolean;
  busy?: boolean;
  onComplete: (goalId: string) => void;
}

export function NextActionCard({
  recommendation,
  bonusPercent,
  allDoneToday,
  busy = false,
  onComplete,
}: NextActionCardProps) {
  if (!recommendation) {
    if (!allDoneToday) return null;
    return (
      <section
        data-testid="next-action-done"
        className="flex items-center gap-3 rounded-[14px] border border-sf-energia/35 bg-sf-energia/10 px-3.5 py-2.5"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-sf-energia text-sf-void">
          <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
        </span>
        <p className="text-xs font-semibold text-sf-text">
          Dia garantido! Todas as metas de hoje concluídas.
        </p>
      </section>
    );
  }

  const { goal, attribute, reasonKind, reasonLabel } = recommendation;
  const theme = getAttributeTheme(attribute);
  const xpPreview = applyDisciplineBonus(goal.xpReward, bonusPercent);
  const urgent = reasonKind === 'save_demotion';
  const accentBar = urgent ? '#FF4D5A' : theme.color;

  return (
    <section
      data-testid="next-action-card"
      className="flex items-center gap-3 overflow-hidden rounded-[14px] border border-sf-border/80 bg-sf-surface py-2.5 pl-3 pr-3"
      style={{ borderLeftWidth: '3px', borderLeftColor: accentBar }}
    >
      <button
        type="button"
        data-testid="next-action-complete-btn"
        disabled={busy}
        aria-label={`Concluir próxima ação: ${goal.title}`}
        onClick={() => onComplete(goal.id)}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border-2 transition-colors hover:opacity-90 disabled:opacity-50"
        style={{
          borderColor: theme.color,
          backgroundColor: theme.softBg,
          color: theme.color,
        }}
      >
        {busy ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <Check className="h-5 w-5" aria-hidden="true" />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1 truncate font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-sf-inteligencia">
          <Target className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="truncate">
            Próxima ação ·{' '}
            <span className={urgent ? 'text-sf-forca' : 'text-sf-disciplina-gold'}>
              {reasonLabel}
            </span>
          </span>
        </p>
        <p className="mt-0.5 truncate text-sm font-bold text-sf-text">{goal.title}</p>
      </div>

      <span
        className="shrink-0 font-mono text-xs font-bold tabular-nums"
        style={{ color: theme.textColor }}
      >
        +{xpPreview} XP
      </span>
    </section>
  );
}
