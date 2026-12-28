import { Check, Loader2, Sparkles, Target } from 'lucide-react';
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
        className="flex items-center gap-3 rounded-[14px] border border-sf-energia/40 bg-sf-energia/10 px-4 py-3"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-sf-energia text-sf-void">
          <Check className="h-5 w-5 stroke-[3]" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-bold text-sf-text">Dia garantido!</p>
          <p className="text-xs text-sf-text-secondary">
            Todas as metas agendadas de hoje foram concluídas. Streak e atributos protegidos.
          </p>
        </div>
      </section>
    );
  }

  const { goal, attribute, reasonKind, reasonLabel } = recommendation;
  const theme = getAttributeTheme(attribute.slug);
  const xpPreview = applyDisciplineBonus(goal.xpReward, bonusPercent);
  const urgent = reasonKind === 'save_demotion';

  return (
    <section
      data-testid="next-action-card"
      className={`rounded-[16px] border p-3.5 shadow-sf-card ${
        urgent
          ? 'border-sf-forca/55 bg-sf-forca/10'
          : 'border-sf-inteligencia/40 bg-sf-surface'
      }`}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-sf-inteligencia">
          <Target className="h-3.5 w-3.5" aria-hidden="true" />
          Próxima Ação
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
            urgent
              ? 'border-sf-forca/50 bg-sf-forca/15 text-sf-forca'
              : reasonKind === 'close_streak'
                ? 'border-sf-disciplina-gold/45 bg-sf-disciplina-gold/15 text-sf-disciplina-gold'
                : 'border-sf-border-strong bg-sf-elevated text-sf-text-secondary'
          }`}
        >
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          {reasonLabel}
        </span>
      </div>

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          data-testid="next-action-complete-btn"
          disabled={busy}
          aria-label={`Concluir próxima ação: ${goal.title}`}
          onClick={() => onComplete(goal.id)}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] border-2 transition-colors hover:opacity-90 disabled:opacity-50"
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
          <p className="truncate text-[15px] font-bold text-sf-text">{goal.title}</p>
          <p className="text-xs text-sf-text-secondary">
            <span style={{ color: theme.textColor }} className="font-semibold">
              {attribute.name}
            </span>{' '}
            • +{xpPreview} XP
            {bonusPercent > 0 ? ` (base ${goal.xpReward} +${bonusPercent}%)` : ''}
          </p>
        </div>
      </div>
    </section>
  );
}
